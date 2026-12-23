# Kits for stories

A kit runs the real engine for its stories. Look for an existing kit whose engine can run your story and add a trait or a verb to it; start a new one only for an engine that no kit runs. The [test-story README](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md) explains the API. This page says what goes where and which helper does which job.

## What goes where

Kits, traits, verbs and readouts live in `src/test-support/`. Traits state the givens, verbs act, readouts return what was seen, and only the spec calls `expect`, because a hidden assertion makes the claim hard to review and keeps another story from using the same readout.

A verb performs one action. It does not run a scenario and hand back the numbers that the spec checks. It fails when it could not do what its name says, because the button is missing or the worker did not start: a story that goes on without its action can still pass. A story about that failure gets a verb of its own. Deferreds, forks and gates stay in the kit under a name from the domain, such as a `saveInFlight()` trait for a save that the server has not answered.

A readout translates typed results into domain words once, so that no spec reads an Exit, a Cause or a `_tag`. It lets unexpected failures through: one that turns every error into `"rejected"` cannot prove a refusal.

When a story needs several packages' harnesses, put them together in one local facade in `test-support` that owns their wiring, scope and domain names.

## Which helper does the job

- **Several checks after one action:** [`outcomes`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md#write-a-story), with `atMost` and its siblings for bounds.
- **A full app on its own database:** [`withIsolatedDatabase`](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#real-commits-an-isolated-database). One wrapping transaction cannot hold the writes of the HTTP and worker pools, and `NOTIFY` fires only on a real commit.
- **A repository on one connection:** [`withTestTransaction`](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md#ordinary-tests-rollback).
- **A person who is already signed in:** [a minted session and `seedCookies`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#start-signed-in).
- **An outside HTTP service:** [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).
- **An email that somebody receives:** [`inbox`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/README.md#email-delivery), with a worker that sends instead of logging, as the starter's `startWorker` does.
- **Work that a job does:** [`makePgBossTesting`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/jobs.md#the-work-ran) and its `runUntilIdle()`. Fail the verb when it returns a job, unless the story is about that failure.
- **A refusal:** [`answered`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md#write-a-story), which reads a reply as `"failed with forbidden"` in a row of `outcomes`.
- **Time that passes:** [the controlled clock](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md#let-a-timer-fire). It stands still until a verb advances it, so [records written in a row share a timestamp](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md#start-at-a-certain-time).
- **A signal from the engine:** [`until`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md#wait-for-a-signal), or `untilLogged` from `logRecorder` for a log line.
- **PostgreSQL's catalog views, which send no signal:** [`observeUntil`](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/races-and-waiting.md#wait-for-postgresql-state-that-sends-no-notification), and use it for nothing else.
- **A screen:** [`screenDriver`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md). Name a form control by its label and everything else by role and name, so that the story fails when the name breaks.
- **A screen that finishes its own work:** `settle()`, with [`activityScreenSignal`](https://github.com/ShivaeDev/platform/blob/main/packages/contract/README.md#test-it) for contract clients. A fake host has to install the command guard and serve the sync command; [`layerLiveMemoryProtocol`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#serve-a-contract-without-a-socket) does both.
- **A screen that shows somebody else's write:** `sync()`, with `screenSync(client, registry)` from `@shivaedev/contract/screenSync.ts`.
- **Both in an app that connects inside `SessionApp`:** [`connectionActivity`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#settle-a-screen-of-the-whole-app).
- **The app on a phone:** [`installedPhone`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md#open-the-app), whose driver waits for all of these.
- **A slow reply, while everything else arrives:** [`heldReplies`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#hold-the-reply-to-a-named-call).
- **A redirect outside React:** the screen driver's `navigatedAway`.
- **The spans that a host exports:** [`otlpReceiver`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/traces-and-logs.md#telemetry-that-an-app-exports) and its `flushHost`.

A story waits for a signal, never for real time. A deadline only makes a broken story fail; reaching it proves nothing, and in particular not that nothing happened. An engine with a clock of its own, such as a simulation, is driven by the kit as well, because advancing Effect's clock does not move it.

## When no helper fits

A kit that has to decode HTTP or RPC by hand, write schema SQL, poll, or guess when a screen has settled has found a gap in the framework. Report it to Platform instead of filling it in the kit, where every app would carry its own copy.

Improve the kit before you reach for a real browser or a device. Those make everyone wait for minutes, and they collect the edge cases that nobody found a place for. They are for the one claim that only they can show, such as a new app that comes alive in Chromium.

## When a story fails only sometimes

It has a cause, and a green second run hides it. Do not raise the time limit and do not retry. Repeat the story beside other busy workers until it fails, find the cause, and show that the same run passes after the fix. The usual causes:

- **It shares something with the tests beside it**, such as a process group, a port, a folder, a lock file or the name under which the machine registers its databases. Give each story its own.
- **It waits for the wrong thing.** A timer, a poll or a screen that looks finished ends the wait before the change that the story claims. Wait for the engine's signal of that change.
- **The first story pays for everyone.** A compiler start or a build that a file needs once runs inside the first story's time limit. Do that work in the kit, before the stories begin.

## Run one spec

From the app's directory:

```sh
pnpm run test <file> --maxWorkers=2
```

Leave out `--`: pnpm passes the arguments on as they are. A PostgreSQL story without its database URL is skipped and says so, and a skipped story proves nothing.
