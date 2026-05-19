# YouTube Dial

Windows-only Stream Deck Plus plugin for controlling the currently audible YouTube tab in Chrome.

## What It Does

- Rotate clockwise: seek forward 2 seconds per tick.
- Rotate counterclockwise: seek backward 2 seconds per tick.
- Press the dial: restart the current video.
- Touch strip: shows connection and YouTube target status.

## Build

```powershell
npm install
npm test
npm run build
```

## Load The Chrome Extension

1. Open Chrome.
2. Go to `chrome://extensions`.
3. Enable Developer mode.
4. Click Load unpacked.
5. Select `dist/chrome-extension`.

## Load The Stream Deck Plugin

1. Open the Stream Deck app.
2. Install or open `com.jesses.youtubedial.sdPlugin`.
3. Drag "YouTube Dial Scrub" onto a Stream Deck Plus dial.

## Use It

1. Start a YouTube video in Chrome.
2. Leave it playing so Chrome marks the tab as audible.
3. Use the dial to seek or press to restart.

If the touch strip shows "No YouTube audio", start playback in a YouTube tab. If it shows "Chrome extension offline", reload the Chrome extension.
