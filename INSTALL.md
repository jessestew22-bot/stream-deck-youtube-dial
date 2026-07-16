# Install YouTube Dial v0.3.0

## Requirements

- Windows 10 or newer.
- Elgato Stream Deck 7.1 or newer.
- A Stream Deck+.
- Google Chrome 116 or newer.

## Install

1. Download `youtube-dial-v0.3.0-windows.zip` from the latest GitHub release.
2. Extract the ZIP to a permanent folder. Do not delete or move the extracted Chrome extension folder after loading it.
3. Double-click `com.jesses.youtubedial.streamDeckPlugin` and approve the Stream Deck installation.
4. Open Chrome and go to `chrome://extensions`.
5. Enable **Developer mode**.
6. Click **Load unpacked** and select the extracted `chrome-extension` folder.
7. Restart the Stream Deck app once so the plugin and local helper start cleanly.
8. In Stream Deck, find **YouTube Dial** and drag the actions you want onto two dials:
   - **YouTube Dial Speed** — rotate by 0.05x; press to reset to 1.00x.
   - **YouTube Dial Scrub** — rotate by 2 seconds; press to restart the video.

## Use

1. Start a YouTube video in Chrome.
2. Leave the video playing so Chrome marks the tab as audible.
3. Turn or press either configured Stream Deck+ dial.

## Troubleshooting

### No YouTube audio

Start playback in a regular `youtube.com` tab. The extension intentionally targets the currently audible YouTube tab.

### Chrome extension offline

Restart Stream Deck once and wait up to 15 seconds. The Chrome extension delays and retries its local connection so normal helper restarts do not generate a storm of failed connection attempts.

### The dial does nothing on an existing YouTube tab

Reload that YouTube tab once after the first extension installation. Future plugin or helper restarts should recover automatically.

### Chrome shows a Developer mode warning

That warning is expected for an unpacked extension. This project is distributed directly from GitHub and is not currently listed in the Chrome Web Store.

## Uninstall

- In Stream Deck, open plugin management and uninstall **YouTube Dial**.
- In `chrome://extensions`, remove **YouTube Stream Deck Dial Bridge**.
