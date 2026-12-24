---
"@shivaedev/native": patch
---

### Fixed

- Apps built with Capacitor 9 install a new page from your host again. Their updater refused every one, so the offer to restart never came. Upgrade and deploy the host; the installed apps need no store build.
