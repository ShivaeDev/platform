# Kits for stories

A kit runs the real engine for its stories. Look for an existing kit whose engine can run your story and add a trait or a verb to it; start a new one only for an engine that no kit runs. The [test-story guide](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md) shows how to write one. This page says what goes where.

## What goes where

Kits, traits, verbs and readouts live in `src/test-support/`. Traits state the givens, verbs act, readouts return what was seen, and only the spec calls `expect`, because a hidden assertion makes the claim hard to review and keeps another story from using the same readout.

A verb performs one action. It does not run a scenario and hand back the numbers that the spec checks. It fails when it could not do what its name says, because the button is missing or the worker did not start: a story that goes on without its action can still pass. A story about that failure gets a verb of its own. Deferreds, forks and gates stay in the kit under a name from the domain, such as a `saveInFlight()` trait for a save that the server has not answered.

A readout translates typed results into domain words once, so that no spec reads an Exit, a Cause or a `_tag`. It lets unexpected failures through, or `"rejected"` proves no refusal.

When a story needs several packages' harnesses, put them together in one local facade in `test-support` that owns their wiring, scope and domain names.

## Which helper does the job

Look before you write your own. The [test-story guide](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md#when-a-story-needs-more) says where to find it for pages, time, HTTP, logs, jobs, emails, phones and databases. These choices decide whether a story proves anything:

- **An app runs on a database of its own**, not inside one transaction that rolls back. The HTTP and worker pools write on other connections, and `NOTIFY` fires only on a real commit.
- **A control is found by its label and everything else by role and name**, so that the story fails when the name breaks. Text is read with `text(target)`, because `textContent` glues blocks into "1 week1 of 2".
- **`settle()` waits for the person's own action, `sync()` for somebody else's.** Use `sync()` before you claim that nothing changed.
- **A refusal is read with [`answered`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md#check-several-things-after-one-act)**, which names its reason.
- **A second person or device acts through a page or a client of its own**, while the first one is at the screen. The [guide to screens](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#a-second-device-or-person) has the kit and the story.
- **An email is read from the inbox**, with a worker that sends instead of logging, as the starter's `startWorker` does.
- **Two people who act at once go through [`everyOrder`](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/races-and-waiting.md#two-people-act-at-once)**, which tries every order of their statements. Calls that are only started together meet in one order, by chance.
- **[`observeUntil`](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/docs/races-and-waiting.md#wait-for-postgresql-state-that-sends-no-notification) is for PostgreSQL's catalog views**, which send no signal, and for nothing else.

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
pnpm test <file> --maxWorkers=2
```

Leave out `--`: pnpm passes the arguments on as they are. A PostgreSQL story without its database URL is skipped and says so, and a skipped story proves nothing.
