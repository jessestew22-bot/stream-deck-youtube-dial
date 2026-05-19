# YouTube Stream Deck Plus Dial Plugin Design

Date: 2026-05-19

## Goal

Build a Windows-only v1 Stream Deck Plus plugin that lets a dial control playback position for the currently audible YouTube tab in Chrome, even when YouTube is not the focused tab and when Chrome is minimized, as long as the tab remains loaded and controllable by Chrome.

## User-Facing Behavior

- The plugin provides one Stream Deck Plus dial action named "YouTube Dial Scrub".
- Rotating the dial clockwise seeks the currently audible YouTube video forward by 2 seconds per dial tick.
- Rotating the dial counterclockwise seeks the currently audible YouTube video backward by 2 seconds per dial tick.
- Pressing the dial restarts the current video or song by seeking to 0:00.
- The Stream Deck Plus touch strip shows status feedback:
  - "Connected" when the bridge and Chrome extension are connected.
  - "No YouTube audio" when no audible YouTube tab is available.
  - "Helper offline" when the Stream Deck plugin cannot reach the local helper.
  - "Chrome extension offline" when the helper is running but the Chrome extension is not connected.

## Scope

V1 targets regular YouTube pages on `youtube.com`. YouTube Music is intentionally out of scope for v1, but the browser-side control code will use a site adapter boundary so `music.youtube.com` support can be added later without changing the Stream Deck dial action or local bridge protocol.

V1 does not implement touch-to-scrub, preview scrubbing, keyboard shortcut fallback, multi-tab selection, or all-tabs control.

## Architecture

The system has four parts:

1. Stream Deck plugin
   - Runs inside the Stream Deck plugin runtime.
   - Registers an encoder action for Stream Deck Plus dials.
   - Handles dial rotate and dial press events.
   - Starts or connects to the local helper.
   - Sends high-level playback commands to the helper.
   - Updates touch strip feedback using the Stream Deck SDK's dial layout APIs.

2. Local helper
   - Windows-only local process started by the Stream Deck plugin.
   - Hosts a localhost WebSocket endpoint for command and status messages.
   - Relays commands from the Stream Deck plugin to the Chrome extension.
   - Relays status from the Chrome extension back to the Stream Deck plugin.
   - Avoids Chrome Native Messaging so setup does not require Windows registry registration.

3. Chrome extension service worker
   - Uses Manifest V3.
   - Sets `minimum_chrome_version` to 116 because Chrome's extension service worker WebSocket support depends on Chrome 116 or newer.
   - Connects to the local helper over localhost WebSocket.
   - Maintains a keepalive ping while connected, following Chrome's MV3 WebSocket service worker guidance.
   - Finds the currently audible YouTube tab.
   - Sends control requests to the content script in that tab.

4. YouTube content script
   - Runs on matching YouTube pages.
   - Locates the page's HTML video element.
   - Applies relative seeks and restart commands directly to the video element.
   - Reports success, failure, current time, and basic page/player status back through the extension.

## Command Protocol

The Stream Deck plugin sends commands to the helper in a small JSON protocol:

```json
{
  "type": "command",
  "command": "seekBy",
  "seconds": 2,
  "requestId": "..."
}
```

```json
{
  "type": "command",
  "command": "restart",
  "requestId": "..."
}
```

The helper forwards commands to the connected Chrome extension. The extension responds with status messages:

```json
{
  "type": "status",
  "state": "ok",
  "message": "Connected"
}
```

```json
{
  "type": "status",
  "state": "no_target",
  "message": "No YouTube audio"
}
```

```json
{
  "type": "status",
  "state": "error",
  "message": "Helper offline"
}
```

```json
{
  "type": "status",
  "state": "extension_offline",
  "message": "Chrome extension offline"
}
```

## Target Selection

The Chrome extension selects the target tab by querying Chrome tabs for audible YouTube pages. The first version uses the currently audible regular YouTube tab. If multiple matching audible tabs exist, the extension chooses the most recently active audible YouTube tab when that information is available; otherwise it chooses the first matching audible tab returned by Chrome.

If no audible YouTube tab exists, the extension does not fall back to focused tabs. It returns "No YouTube audio" so behavior remains predictable.

## Error Handling

- If the local helper is not running, the Stream Deck plugin attempts to start it and shows "Helper offline" until it connects.
- If the Chrome extension is not connected, the helper reports an offline extension state.
- If Chrome reports no audible YouTube tab, the touch strip shows "No YouTube audio".
- If the content script cannot find a video element, the extension reports a player-not-found error and the touch strip shows a concise failure state.
- Seek commands clamp at the browser player's natural bounds. Seeking backward before 0:00 restarts at 0:00.

## Install and Setup Expectations

The target setup should require as little manual work as practical:

- Install or load the Stream Deck plugin.
- Load the unpacked Chrome extension once in Chrome.
- Add the "YouTube Dial Scrub" action to a Stream Deck Plus dial.

The design avoids Chrome Native Messaging because that route requires registering a native messaging host in the Windows registry. A localhost bridge keeps v1 easier to install and debug for a personal Windows setup.

## Testing Strategy

Manual verification:

- With one audible YouTube tab in Chrome, rotate clockwise and confirm the video advances by about 2 seconds per tick.
- Rotate counterclockwise and confirm the video moves backward by about 2 seconds per tick.
- Press the dial and confirm the video seeks to 0:00.
- Put YouTube in a background tab and repeat the controls.
- Minimize Chrome and repeat the controls while the tab remains audible.
- Stop YouTube audio and confirm the touch strip reports "No YouTube audio".
- Disconnect or disable the Chrome extension and confirm the touch strip reports an offline state.

Automated or semi-automated verification:

- Unit test the JSON command protocol and helper routing behavior.
- Unit test the content script player adapter with mocked video elements.
- Smoke test the helper WebSocket with simulated Stream Deck and extension clients.

## Design References

- Stream Deck SDK dials and touch strip documentation: https://docs.elgato.com/streamdeck/sdk/guides/dials/
- Chrome extension WebSockets in service workers: https://developer.chrome.com/docs/extensions/how-to/web-platform/websockets
- Chrome Native Messaging setup requirements: https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
