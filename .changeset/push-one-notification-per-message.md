---
"@shivaedev/push": minor
"@shivaedev/native": patch
---

### Breaking

- `@shivaedev/push`: `send` no longer takes `collapseId`, and `CollapseIdTooLong` is gone with it. Remove the field and the error's handling. Each message now shows as its own notification, and a repeated delivery still replaces its first copy. Phones with an older build of the app open the new messages, and messages that were queued before the upgrade are still delivered.
- `@shivaedev/push`: `definePush` no longer takes `answers.lifetime`. Remove it. An answer is always valid for a week.

### Changed

- `@shivaedev/native`: an Android app always replaces a notification by its message id and no longer reads a collapse id from the sealed message.
