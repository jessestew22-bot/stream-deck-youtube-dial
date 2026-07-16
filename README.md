# YouTube Dial for Stream Deck+

Control the currently audible YouTube video in Chrome with two separate Stream Deck+ dial actions.

- **YouTube Dial Scrub** — rotate to seek backward or forward by 2 seconds per tick; press to restart the video.
- **YouTube Dial Speed** — rotate to change playback speed by 0.05x per tick; press to reset to 1.00x.

Playback speed is limited to YouTube's practical range of 0.25x–4.00x. The touch strip shows connection, targeting, and speed status without mixing feedback between the two dials.

## Download

Download the latest Windows release from [GitHub Releases](https://github.com/jessestew22-bot/stream-deck-youtube-dial/releases/latest). The combined Windows ZIP contains:

- A proper `.streamDeckPlugin` installer.
- The unpacked Chrome extension.
- A copy of the setup guide.

See [INSTALL.md](INSTALL.md) for the complete setup and troubleshooting steps.

## Requirements

- Windows 10 or newer.
- Elgato Stream Deck 7.1 or newer.
- A Stream Deck+ with encoder dials.
- Google Chrome 116 or newer.

## How it works

The Stream Deck plugin starts a local WebSocket helper on `127.0.0.1:43871`. The Chrome extension connects to that local helper and applies commands to the currently audible YouTube tab. It does not use a cloud service or send browsing data to an external server.

The Chrome extension requests only the permissions needed to:

- Find the audible YouTube tab.
- inject the small YouTube controller when needed.
- keep its Manifest V3 connection healthy with an alarm.

## Build from source

```powershell
npm install
npm test
npm run build
npm run package:release
```

Release artifacts are written to `release/`.

## Project layout

- `src/plugin` — Stream Deck actions and local-helper client.
- `src/helper` — local WebSocket bridge.
- `src/extension` — Chrome Manifest V3 extension.
- `com.jesses.youtubedial.sdPlugin` — built Stream Deck plugin directory.
- `scripts/package-release.ps1` — repeatable Windows release packaging.

## Privacy and security

All control traffic stays on the local machine. The helper binds only to the loopback address. Please report security concerns privately using the guidance in [SECURITY.md](SECURITY.md).

## License

MIT License. See [LICENSE](LICENSE).
