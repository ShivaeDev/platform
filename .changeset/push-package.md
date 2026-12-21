---
"@shivaedev/push": minor
---

### Added

- `@shivaedev/push` sends notifications to an app's phones straight through APNs and FCM, with each message sealed by the phone's own AES-256-GCM device key so providers, job storage and logs see only the app's placeholder and sealed text. `definePush({ name, placeholder, answers })` returns `send(owner, message)`, which refuses a payload over 4 KB with `PushTooLarge` and queues one durable delivery per phone, the producer and worker Layers, and `answerRoute(handler)`, which serves `POST /push/answer` for background notification buttons. `PushDevices` registers, forgets and lists phones by owner, `pushMigration` creates their tables, `pushTransportLayer()` sends with the keys in `APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC` and `FCM_SERVICE_ACCOUNT`, and a provider's dead-token answer forgets the phone. `wire.ts` holds the registration and sealed-message Schemas the phone side shares, and `pushPhones()` gives app stories phones that stand in for Apple and Google.
