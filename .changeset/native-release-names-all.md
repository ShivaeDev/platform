---
"@shivaedev/native": patch
---

### Changed

- `release` names every independent problem before the build in one answer. It stopped at the first problem of the upload key, the App Store Connect key, Google Play and the served update.
- `release` leaves to the stores and their tools what they refuse themselves: a build number above 2100000000, an upload key that is too short or ends too early, an example's id or team, and a signed file made for debugging. `APPLE_TEAM_ID` counts only when the declaration has no `association.appleTeam`.
