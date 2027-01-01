# @shivaedev/push

This package lets a Platform application send notifications to its people's phones straight through APNs and FCM, with the text sealed so that only the phone can read it. Applications own their message wording, their placeholder and what an answer from a button does; this package owns everything between the two.

When goals conflict, the phone's ability to read every message comes first, then the privacy of its text, then delivery that survives provider outages, then speed.

[The wire format](docs/wire-format.md) in `src/wire.ts` and the sealing are a contract with native code on phones that nobody can update from here. Change them only together with `@shivaedev/native`'s push part, and keep `wire.ts` free of server code and Node builtins, because the phone's bundle imports it. Text that the person reads never leaves the server unsealed: providers, job storage and logs see the placeholder and the sealed text only.

PostgreSQL and the jobs package own retries and deferral, so do not build another retry engine here. A provider's answer decides one of three things: the device is gone and is forgotten, the attempt may pass later and retries, or the notification itself is refused and fails for good. Prove each answer at a fake provider with real PostgreSQL behind the queue.

A message that stays becomes a Live Activity on an iPhone. The usual way to end one needs a token that the app must send after the start, and iOS often gives that token late or never to an app that was closed. So each Live Activity gets a broadcast channel of its own, which the server can end without the phone's help. An app may have only 10,000 channels, so one is closed when its time is over. Where Apple gives none, the message goes out as a notification: a reminder that does not stay is better than none.
