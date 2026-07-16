# Security policy

## Supported version

Security fixes are provided for the latest published release.

## Reporting a vulnerability

Please do not open a public issue for a vulnerability that could put users at risk. Use GitHub's private vulnerability reporting feature on this repository instead.

Include the affected version, reproduction steps, expected impact, and any suggested fix. Avoid including unrelated browsing data, credentials, or other sensitive information.

## Security model

- The helper listens only on `127.0.0.1:43871`.
- The Chrome extension is limited to YouTube host permissions.
- Commands target the currently audible regular YouTube tab.
- No cloud backend, analytics service, or external telemetry is used.
