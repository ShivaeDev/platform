---
"@shivaedev/agent": minor
---

### Breaking

- `makeRunRegistry` no longer accepts `capacity` or `timeToLive`. Delete both options; the registry now keeps at most 10,000 attempts, each for 24 hours after its claim or latest evidence.
