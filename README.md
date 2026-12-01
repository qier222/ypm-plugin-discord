# Discord for YesPlayMusic

English · [简体中文](README.zh-CN.md)

Official Discord plugin for [YesPlayMusic](https://github.com/qier222/YesPlayMusic) 3.1+: shows what you're listening to on your Discord profile (Rich Presence), with the title, artist, album art and progress. It provides no music of its own; tracks from your local library and from any other plugin are shown.

The plugin doesn't go online. It sets your status through the Discord client on your computer, so the Discord desktop app needs to be running (Flatpak, Snap and Vesktop work too).

## Install

- Open YesPlayMusic → **Settings → Plugins → Official Plugins** and install **Discord**, or paste `github.com/qier222/ypm-plugin-discord` into **Install Plugin**.
- It works right away, with no sign-in. If Discord starts after YesPlayMusic, your status shows up within 30 seconds.

## Settings

In **Settings → Plugins → Discord → ⋯ → Plugin Settings…**:

- **Show in the member list**: whether "Listening to" is followed by the song title, the artist, or YesPlayMusic.
- **Show while paused**: by default the status is cleared when you pause; turn this on to show "Paused" instead.
- **Discord application ID (optional)**: to replace "YesPlayMusic" with another name, create an application in the [Discord Developer Portal](https://discord.com/developers/applications) and enter its ID here.

## Notes

- Album art only shows when the track's source provides an https image; local tracks show the YesPlayMusic icon.
- When the track has a web link, your status gets an "Open song" button. Other people see it, but you don't; that's a Discord limitation.
- If "Share my activity" is turned off in Discord's Activity Privacy settings, nobody else sees this status.

## License

[MIT](LICENSE)
