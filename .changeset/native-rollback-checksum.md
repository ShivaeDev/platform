---
"@shivaedev/native": patch
---

### Fixed

- `@shivaedev/native`: The `updates` part remembers a rolled-back page by the checksum of its archive instead of the plugin's label, so a script that starts a broken page under the version of the host's update can no longer make the phone refuse that update.
