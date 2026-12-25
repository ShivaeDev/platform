# @shivaedev/push

This package lets a Platform application send notifications to its people's phones straight through APNs and FCM, with the text sealed so that only the phone can read it. Applications own their message wording, their placeholder copy and what an answer from a notification button does; this package owns the wire format the phone side reads, the device storage, which kinds of news each person wants, the sealing, the provider transports, dead-token cleanup, the answer route and the phones that stand in for Apple and Google in stories. Read the [README](README.md) for composition and usage, and [the wire format](docs/wire-format.md) before you touch what a phone receives.

The wire format in `src/wire.ts` and the sealing are a contract with native code on the phone: change them only together with `@shivaedev/native`'s push part, and keep `wire.ts` free of server code and Node builtins because the phone bundle imports it. Text that the person reads never leaves the server unsealed: providers, job storage and logs see the placeholder and the sealed text only. The sealing does not hide anything from someone who holds the app's database, which stores device keys and answer data in plain text. The owner id is not sealed.

Delivery runs through `@shivaedev/jobs`; PostgreSQL and the jobs package own retries and deferral, so do not build another retry engine here. A provider's answer decides one of three things: the device is gone and is forgotten, the attempt may pass later and retries, or the notification itself is refused and fails for good. Prove each answer at a fake provider with real PostgreSQL behind the queue.

When goals conflict, the phone's ability to read every message comes first, then the privacy of its text, then delivery that survives provider outages, then speed.

Follow the repository [guidance](../../AGENTS.md) for package conventions and changesets.
