---
"@shivaedev/identity": patch
---

### Changed

- A changed password signs out the person's other devices, also when an application calls Better Auth's `changePassword` itself and leaves out `revokeOtherSessions`. The device that made the change stays signed in with the new session of the answer.
- A changed password disconnects the person's AI clients, as a reset already did.
