---
"@shivaedev/push": minor
"@shivaedev/native": minor
---

### Breaking

- `@shivaedev/push`: Run `pnpm migrate` for the new columns `token` and `sealed` of `push_standing`.

### Added

- `@shivaedev/push`: `Push.update` changes what stands on a person's phones in place and without a sound.
- `@shivaedev/push`: A message that stays shows a bar with `progress` and counts down to `countdown`, on both phones and beside the camera. It needs a new store release of the app.
