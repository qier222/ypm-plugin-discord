# Discord for YesPlayMusic

[English](README.md) · 简体中文

[YesPlayMusic](https://github.com/qier222/YesPlayMusic) 3.1+ 官方 Discord 插件：在你的 Discord 个人资料上显示「正在听」（Rich Presence）：歌名、歌手、专辑封面和进度。不提供音乐，本地音乐和其他插件里的歌都会显示。

插件不联网，只通过本机的 Discord 客户端设置状态，所以需要电脑上开着 Discord 桌面版（也支持 Flatpak、Snap 和 Vesktop）。

## 安装

- 打开 YesPlayMusic → **设置 → 插件 → 官方插件**，安装 **Discord**；或者在 **安装插件** 里粘贴 `github.com/qier222/ypm-plugin-discord`。
- 装好就能用，不用登录。Discord 晚于 YesPlayMusic 打开时，最多 30 秒内会显示出来。

## 设置

在 **设置 → 插件 → Discord → ⋯ → 插件设置…** 里：

- **成员列表里显示**：「正在听」后面显示歌名、歌手，还是 YesPlayMusic。
- **暂停时也显示**：默认暂停时清掉状态；打开后显示「已暂停」。
- **Discord 应用 ID（可选）**：想把「YesPlayMusic」换成别的名字时，在 [Discord 开发者后台](https://discord.com/developers/applications) 建一个应用，把它的 ID 填在这里。

## 说明

- 专辑封面只有在歌曲来源给的是 https 网络图片时才能显示；本地音乐显示 YesPlayMusic 的图标。
- 歌曲有网页链接时，状态上会有「打开歌曲」按钮（别人能看到，你自己看不到，这是 Discord 的限制）。
- Discord 的「活动隐私」设置里关掉「显示当前活动」时，别人看不到这个状态。

## 协议

[MIT](LICENSE)
