---
"@shivaedev/test-story": minor
---

### Breaking

- `forwardingProxy` no longer takes `localAddress`, and `loopbackServer` no longer takes `host` or `port`. Delete them: the app sees the proxy's connection come from `127.0.0.1`, and a loopback server always listens there on a free port.
