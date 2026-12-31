---
"@shivaedev/push": minor
"@shivaedev/native": minor
---

### Breaking

- `@shivaedev/push`: Run `pnpm migrate` for the new columns `token` and `sealed` of `push_standing`.

### Added

- `@shivaedev/native`: A button of the `push` part with `reply` takes a typed answer right in the notification. It needs a new store release.
- `@shivaedev/push`: The handler of `answerRoute` gets what the person typed as `text`.
- `@shivaedev/push`: A message with a `picture` shows it, from a path on your host or an `https` address. An app from before this version shows the message without it.
- `@shivaedev/push`: `Push.update` changes what stands on a person's phones in place and without a sound.
- `@shivaedev/push`: A message that stays shows a bar with `progress` and counts down to `countdown`, on both phones and beside the camera. It needs a new store release of the app.
