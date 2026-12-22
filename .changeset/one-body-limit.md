---
"@shivaedev/server": minor
---

### Changed

- The warning for an oversized socket message no longer carries `rpc.messageSize`, which always read `unknown`. `rpc.maxBodySize` and `url.path` stay.

### Breaking

- `MAX_BODY_SIZE` and `config.maxBodySize` take 1 to 2147483647 bytes, and any other value stops the start with a config error. Zero used to refuse every call, and a larger number was accepted. Set the size of the largest call you want to allow.
