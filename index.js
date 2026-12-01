// Discord 状态插件（YesPlayMusic 3.0）：在 Discord 个人资料上显示「正在听」。
//
// 不提供音乐，也不联网：通过本机的 Discord IPC（discord-ipc-N）设置 Rich Presence。
// 应用每次播放状态变了（换歌、播放 / 暂停、拖进度、停止）都会调 playback。
// Discord 没开时什么都不做，之后每 30 秒试着连一次；关掉应用时 Discord 会自己清掉状态。

const t = host.t;

/// 在 Discord 开发者后台创建的应用 ID，显示成「正在听 YesPlayMusic」。
const defaultAppId = "1574559592992473158";

const OP_HANDSHAKE = 0, OP_FRAME = 1, OP_CLOSE = 2, OP_PING = 3, OP_PONG = 4;
const readTimeoutMs = 5000;
const retryMs = 30000;

const enc = new TextEncoder();
const dec = new TextDecoder();

function appId() {
  return String(host.setting("appId") || "").trim() || defaultAppId;
}

/// Discord 可能开在这些地方：普通安装、Flatpak、Snap、Vesktop。
function pipeNames() {
  const subdirs =
    host.platform === "windows"
      ? [""]
      : ["", "app/com.discordapp.Discord/", "snap.discord/", ".flatpak/dev.vencord.Vesktop/xdg-run/"];
  const out = [];
  for (let i = 0; i < 10; i++) for (const d of subdirs) out.push(`${d}discord-ipc-${i}`);
  return out;
}

function frame(op, obj) {
  const body = enc.encode(JSON.stringify(obj));
  const out = new Uint8Array(8 + body.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, op, true);
  dv.setUint32(4, body.length, true);
  out.set(body, 8);
  return out;
}

function withTimeout(promise, ms, onTimeout) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => {
        onTimeout();
        reject(new Error("Discord did not answer"));
      }, ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

class Discord {
  constructor(conn) {
    this.conn = conn;
    this.buf = new Uint8Array(0);
    this.nonce = 0;
  }

  static async connect(id) {
    for (const name of pipeNames()) {
      let conn;
      try {
        conn = await host.ipc.connect(name);
      } catch (_) {
        continue;
      }
      const d = new Discord(conn);
      try {
        await d.send(OP_HANDSHAKE, { v: 1, client_id: id });
        const r = await d.receive();
        if (r.op === OP_FRAME && r.data?.evt === "READY") return d;
        throw new Error(r.data?.message || "Discord refused the connection");
      } catch (e) {
        d.close();
        throw e;
      }
    }
    return null;
  }

  send(op, obj) {
    return this.conn.write(frame(op, obj));
  }

  /// 下一帧。Discord 发来的 PING 顺手回掉。
  async receive() {
    for (;;) {
      if (this.buf.length >= 8) {
        const dv = new DataView(this.buf.buffer, this.buf.byteOffset, this.buf.byteLength);
        const op = dv.getUint32(0, true);
        const len = dv.getUint32(4, true);
        if (this.buf.length >= 8 + len) {
          const data = JSON.parse(dec.decode(this.buf.subarray(8, 8 + len)) || "null");
          this.buf = this.buf.slice(8 + len);
          if (op === OP_PING) {
            await this.send(OP_PONG, data);
            continue;
          }
          if (op === OP_CLOSE) throw new Error(data?.message || "Discord closed the connection");
          return { op, data };
        }
      }
      const chunk = await withTimeout(this.conn.read(), readTimeoutMs, () => this.close());
      if (!chunk) throw new Error("Discord closed the connection");
      const next = new Uint8Array(this.buf.length + chunk.length);
      next.set(this.buf);
      next.set(chunk, this.buf.length);
      this.buf = next;
    }
  }

  async setActivity(activity) {
    const nonce = String(++this.nonce);
    await this.send(OP_FRAME, { cmd: "SET_ACTIVITY", args: { pid: host.pid, activity }, nonce });
    // 等到这条的回复；中间别的事件跳过
    for (;;) {
      const r = await this.receive();
      if (r.data?.nonce !== nonce) continue;
      if (r.data.evt === "ERROR") throw new Error(r.data.data?.message || "SET_ACTIVITY failed");
      return;
    }
  }

  close() {
    try {
      this.conn.close();
    } catch (_) {}
  }
}

// ───── 状态 ─────

/// Discord 的文字要 2~128 个字符。
function text(s, max = 128) {
  s = String(s || "").trim();
  if (!s) return undefined;
  if (s.length < 2) s += "⠀";
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

const isWeb = (u) => typeof u === "string" && /^https:\/\//i.test(u);

function activityOf({ track, playing, position }) {
  if (!track) return null;
  const paused = !playing;
  if (paused && host.setting("showPaused") !== "true") return null;
  const artists = (track.artists || []).map((a) => a.name).filter(Boolean).join(", ");
  const album = track.album || {};
  const a = {
    type: 2, // Listening
    status_display_type: { artist: 1, app: 0 }[host.setting("statusDisplay")] ?? 2,
    details: text(track.name),
    state: text(paused ? `${t("已暂停")} · ${artists}` : artists),
    assets: {
      large_image: isWeb(album.imageUrl) ? album.imageUrl : "logo",
      large_text: text(album.name),
    },
  };
  if (!paused) {
    const start = Date.now() - (position || 0);
    a.timestamps = { start };
    if (track.duration) a.timestamps.end = start + track.duration;
  }
  if (isWeb(track.url) || /^http:\/\//i.test(track.url || "")) {
    a.buttons = [{ label: text(t("打开歌曲"), 32), url: track.url.slice(0, 512) }];
  }
  return a;
}

let discord = null;
let discordFor = "";
let latest = null; // 最近一次的播放状态
let pending = false;
let busy = false;
let retryTimer = null;

async function apply(state) {
  const id = appId();
  if (!id) return;
  const activity = activityOf(state);
  if (discord && discordFor !== id) {
    discord.close();
    discord = null;
  }
  if (!discord) {
    if (!activity) return; // 没在放、也没连着：不用特地去清
    discord = await Discord.connect(id);
    discordFor = id;
    if (!discord) throw new Error("Discord is not running");
  }
  try {
    await discord.setActivity(activity);
  } catch (e) {
    discord?.close();
    discord = null;
    throw e;
  }
}

/// 只发最新的状态：发送期间来的更新合成一次。
async function drain() {
  if (busy) return;
  busy = true;
  try {
    while (pending) {
      pending = false;
      try {
        await apply(latest);
        clearTimeout(retryTimer);
        retryTimer = null;
      } catch (e) {
        console.debug(`discord: ${e.message}`);
        // Discord 晚开、或者重启了：过一会儿再试
        if (latest?.track && !retryTimer) {
          retryTimer = setTimeout(() => {
            retryTimer = null;
            pending = true;
            drain();
          }, retryMs);
        }
      }
    }
  } finally {
    busy = false;
  }
}

export async function playback(state) {
  latest = state;
  pending = true;
  await drain();
}
