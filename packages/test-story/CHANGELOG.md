# Changelog

## 0.82.0 - 2027-01-02

### Breaking

- `client/reactAct.ts`, `client/adapters/react.ts`, `client/adapters/reactRoot.ts` and `inServerRender` of `server/domDocument.ts` are gone. Run what stood inside them without them.

## 0.81.15 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.

## 0.81.14 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/test-sql` from 0.38.10 to 0.38.11.

## 0.81.13 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.1 to 0.92.2.
- Update `@shivaedev/test-sql` from 0.38.9 to 0.38.10.

## 0.81.12 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.92.0 to 0.92.1.
- Update `@shivaedev/test-sql` from 0.38.8 to 0.38.9.

## 0.81.11 - 2027-01-01

### Changed

- Screen stories take less time, because a look at the page works out the style of each element once, also for its role, its name and its label. Stories about long forms and lists gain most.

### Fixed

- `findText` looks at a page in a fraction of the time. On a page with a long select, each look took a quarter of a second, or two seconds on a busy machine, and a story of live updates could fail because the server of the same process had to wait.

## 0.81.10 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.91.0 to 0.91.1.
- Update `@shivaedev/test-sql` from 0.38.6 to 0.38.7.

## 0.81.9 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.90.1 to 0.91.0.
- Update `@shivaedev/test-sql` from 0.38.5 to 0.38.6.

## 0.81.8 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/test-sql` from 0.38.4 to 0.38.5.

## 0.81.7 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.89.1 to 0.90.0.
- Update `@shivaedev/test-sql` from 0.38.3 to 0.38.4.

## 0.81.6 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.89.0 to 0.89.1.

## 0.81.5 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.88.0 to 0.89.0.
- Update `@shivaedev/test-sql` from 0.38.2 to 0.38.3.

## 0.81.4 - 2027-01-01

### Changed

- `focus` and `blur` of a screen take `{ name, role }` too, such as the slider of a chart.

## 0.81.3 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.86.1 to 0.87.0.

## 0.81.2 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.86.0 to 0.86.1.
- Update `@shivaedev/test-sql` from 0.38.0 to 0.38.1.

## 0.81.1 - 2026-12-31

### Fixed

- The requests of an app that noted the address of its page while its modules loaded reach the host of the story.

## 0.81.0 - 2026-12-31

### Added

- `httpVisitor` returns a `webSocketConstructor`. A client that gets it with the host's URL sends the visitor's current cookies whenever it connects.
- A failed story prints every call to a verb by its name and its arguments, such as `alice opens "my notes"`, so a kit no longer needs `story.tell` in each verb. A verb that tells its own line keeps that line instead. `story.lines` has these lines too.

## 0.80.0 - 2026-12-31

### Breaking

- `screenPending` is gone. Give the screen driver `activity` from `clientActivity`, which knows the work of a contract client.
- The package `@shivaedev/test` is part of this one now and gets no new versions. Import `withLive` from `@shivaedev/test-story/server/withLive.ts`, and `makeEffectIt` from `@shivaedev/test-story/server/runner/adapters/makeEffectIt.ts`. Its own `it` is gone: write a story with a kit, or a plain Vitest test in a `.unit` file.

## 0.79.12 - 2026-12-31

### Changed

- Update `@shivaedev/test-sql` from 0.37.2 to 0.37.3.

## 0.79.11 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/test-sql` from 0.37.1 to 0.37.2.

## 0.79.10 - 2026-12-31

### Changed

- Update `@shivaedev/test-sql` from 0.37.0 to 0.37.1.

## 0.79.9 - 2026-12-31

### Changed

- Update `@shivaedev/test-sql` from 0.36.16 to 0.37.0.

## 0.79.8 - 2026-12-31

### Changed

- A wrong row of `outcomes` names the innermost field that differs, such as `alice's message, at headers.apns-priority: expected "10", but got "5"`. The diff appears only when a value is too long to print or more than three fields differ.
- A story that looks for a button, link or field that is not there is told which ones are, that the page is still busy, or that its text stands inside a longer one. A failure no longer prints the options of every select.

### Fixed

- A matcher inside an expected list or object prints as `StringContaining "B"` instead of its internals.
- A failed readout shows at most 200 characters of each field of its error, so a parse error no longer prints the whole file.

## 0.79.7 - 2026-12-31

### Changed

- A failed story prints the errors that its server logged, each with the nearest lines of your code, so "Something went wrong. Try again." comes with its reason.
- A failed story takes about 40 % fewer characters. It always points at its own line, also when a click, an entry or a request fails later, and shows only the frames of your project. The guide, the rerun command and the diff that repeated the outcome rows are gone.

### Fixed

- A failed server story points at its own line again. When Node loads the test file itself, the story lost that line and showed the kit's own frames.

## 0.79.6 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.83.0 to 0.84.0.

## 0.79.5 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.82.0 to 0.83.0.
- Update `@shivaedev/test-sql` from 0.36.14 to 0.36.15.

## 0.79.4 - 2026-12-26

### Changed

- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.

## 0.79.3 - 2026-12-25

### Changed

- `settle`, `sync`, `gone` and `navigatedAway` of a `screenDriver` wait up to 10 seconds instead of 3, because a page can take that long on a busy machine. Remove a driver's `timeoutMs` of up to 10 seconds that only made room for this. A `find` that waits for the code of a page keeps its own `timeout`, unless the page shows that it is loading.
- `find` and `findText` wait longer than 3 seconds as well while one of the driver's signals is busy, up to 10 seconds. Before, only what the page showed counted, so a page without a loading text ended the wait.
- A wait sees a React update that comes after the driver's signals are idle, such as the state set once a response is read. Before, the update stayed off the page until the wait ended.

### Fixed

- A failed `expect` inside an effect that `answered`, `captureOutcome`, `answerOf`, `causeWords` or `renderOutcome` captures fails its story. Before, it became an answer such as "died with …", and the story passed when nobody read that answer.

## 0.79.2 - 2026-12-25

### Changed

- Update `@shivaedev/test-sql` from 0.36.12 to 0.36.13.

## 0.79.1 - 2026-12-25

### Changed

- Screen stories run up to a tenth faster: finding an element by its role and name no longer computes the style and name of everything else on the page.

## 0.79.0 - 2026-12-25

### Added

- `screenPending({ router })` tells a story kit whether the screen still waits for something.
- `storyRuntime` from `client/storyRuntime.ts` is an atom runtime on the story's clock. Pass it to `clientApp` or `makeClient` as `runtime`.

### Breaking

- `otlpReceiver` no longer has `tracerLayer` and `flush`, and `server/otlpTracing.ts` with the type `OtlpTracerOptions` is gone. Build Effect's `OtlpTracer.layer` with `` url: `${receiver.url}/v1/traces` ``, and send its spans with `receiver.flushHost`, provided with the context that the layer was built into.
- `storyKit` takes no `outbound` map any more. Start `create` with `yield* routeOutbound({ "api.example.com": fake.url })` from `@shivaedev/test-story/server/routeOutbound.ts`, which routes the same requests until the story ends.
- `story.restart` is gone. A story that needs a second start builds it in its kit, as the visitor's `follow` does for a host that started again.
- `browserReads` gives back `protocol`, `subscriptions` and `waitForSubscriptions` only. In place of `reads`, `readCount`, `hints` and `watchHints`, expect what the page shows after `sync()`, or watch a stream with `watchHints` from `@shivaedev/test-kits/contract/testing.ts`.

## 0.78.1 - 2026-12-25

### Changed

- Update `@shivaedev/contract` from 0.79.1 to 0.79.2.
- Update `@shivaedev/test-sql` from 0.36.10 to 0.36.11.

## 0.78.0 - 2026-12-24

### Breaking

- `domFetch` is an Effect: write `const fetch = yield* domFetch(baseUrl)`. Until the story ends, the page's global `fetch` also reaches that host with its cookies, by a path too, so an app can delete one of its own. Only a request that brings a `cookie` header goes out as it is.
- `domPage` is gone, because `domFetch` does its job. Write `yield* domFetch(url)` and take `pending` from what it returns.

## 0.77.1 - 2026-12-24

### Fixed

- A story after one that called `atComputer()` starts in a phone's window again. Before, every later story on the same worker stayed 1440 wide and failed by chance.

## 0.77.0 - 2026-12-24

### Added

- `atComputer()` of the screen driver puts the person at a computer until the story ends.

### Breaking

- A story's page starts in a window of 390 by 844, like a phone's, instead of 1024 by 768. A story about a wide page calls `atComputer()` first, and a kit that made the window small itself no longer has to.

## 0.76.1 - 2026-12-24

### Changed

- Update `@shivaedev/test-sql` from 0.36.9 to 0.36.10.

## 0.76.0 - 2026-12-24

### Breaking

- `forwardingProxy` no longer takes `localAddress`, and `loopbackServer` no longer takes `host` or `port`. Delete them: the app sees the proxy's connection come from `127.0.0.1`, and a loopback server always listens there on a free port.

## 0.75.2 - 2026-12-24

### Fixed

- `domNavigate` asks the host for a page as a browser does, so a host that answers a navigation and a `fetch` differently sends the page or the redirect instead of JSON.

## 0.75.1 - 2026-12-24

### Changed

- Update `@shivaedev/contract` from 0.77.1 to 0.78.0.

## 0.75.0 - 2026-12-24

### Breaking

- A story picks from a list by the words on the screen: `select({ label: "Destination" }, "Paris")`. A hidden value such as `"par"` is refused, and the message lists the words you can use instead.

## 0.74.10 - 2026-12-24

### Changed

- Update `@shivaedev/contract` from 0.77.0 to 0.77.1.

## 0.74.9 - 2026-12-24

### Changed

- Update `@shivaedev/contract` from 0.76.0 to 0.77.0.
- Update `@shivaedev/test-sql` from 0.36.5 to 0.36.6.

## 0.74.8 - 2026-12-24

### Fixed

- `withControlledDate` gives whole milliseconds, as JavaScript's `Date` does. After a jittered wait the story's clock stands at a fraction of a millisecond, and then a session check or a database call inside the story failed with `AuthUnavailable` or `cannot be converted to a BigInt`.

## 0.74.7 - 2026-12-23

### Changed

- Update `@shivaedev/test-sql` from 0.36.4 to 0.36.5.

## 0.74.6 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.3 to 0.76.0.
- Update `@shivaedev/test-sql` from 0.36.3 to 0.36.4.

## 0.74.5 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.2 to 0.75.3.
- Update `@shivaedev/test-sql` from 0.36.2 to 0.36.3.

## 0.74.4 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.1 to 0.75.2.
- Update `@shivaedev/test-sql` from 0.36.1 to 0.36.2.

## 0.74.3 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/test-sql` from 0.36.0 to 0.36.1.

## 0.74.2 - 2026-12-23

### Changed

- When a screen does not settle in time, the failure names what it was still waiting for, as in `Still busy: transport`. The names are those of the driver's `pending`, `activity` and `transport`. `Still busy: nothing` means that the work had finished and the wait missed it.

## 0.74.1 - 2026-12-23

### Changed

- Update `@shivaedev/test-sql` from 0.35.0 to 0.35.1.

## 0.74.0 - 2026-12-23

### Added

- `pageState(root)` from `@shivaedev/test-story/server/pageState.ts` gives a kit's `inspect` the text of a page with its open dialogs and notices, and what stands in its fields. A password shows only as `(hidden)`.

### Changed

- a failed screen story tells each `settle()` with one line instead of two.
- a readout that fails inside `outcomes` is one wrong row with its error, and the other wrong rows are still listed. Before, the story stopped at the first readout that failed. `outcomes` itself no longer fails with the error of a readout.

### Fixed

- a screen driver with a `clock` also moves the clock to a timer that starts after its wait has run out of timers.

### Breaking

- `spanRecorder` no longer has `whenSpanEnds`. Wait for the work that opens the span instead, and then read the span. Before: `yield* recorder.whenSpanEnds((span) => span.name === "slow work")`. After: `yield* Fiber.join(work)`, where `work` is the fiber that runs the slow work, and then `recorder.spans` or `recorder.spansNamed("slow work")`.
- `storyKit({ extends: [...] })` is gone. Write one kit whose `create` opens what both need, and share the verbs as functions that take the engine.
- `server/rpcSocketHost.ts` is gone. For a client that loses its connection, start the real server and drop its connection with `forwardingProxy` from `server/forwardingProxy.ts`.
- `collectUntil` is gone from `server/until.ts`. Use `until` on a stream of the collected values, such as `Stream.scan(stream, (): readonly Value[] => [], (all, value) => [...all, value])`.
- `resultOf` is gone from `server/answers.ts`. Use `answered` on `Effect.fromResult(result)`.
- the `render` of a rendered screen takes only the node. Start a transition in the component that needs one.
- `queries()` is gone from the OTLP receiver. Read `db.query.text` from its `spans`.

## 0.73.0 - 2026-12-23

### Added

- `StoryTell` from `@shivaedev/test-story/server/StoryTell.ts` lets a helper that has no `story.tell` tell a line in the running story.
- `screenDriver` finds a notice outside its `root`, in a live region at the end of `body`, as it finds an open dialog.

### Changed

- The rerun command of a failed story quotes only the words that a shell would split or change, so it reads `vitest run src/a.spec.ts -t 'name of the story'`.
- A failing `outcomes` table names each wrong row in the first line of the error, with what the story expected and what it got. Where a refusal was expected and did not come, the line says that it was allowed.
- A story that uses `yield*` on a plain value, such as the text of a screen, is told to drop the `yield*`.
- When a kit's `create` fails, the message says that the story did not start and names the `*.dom.spec.ts` file name for a missing `window`.

### Breaking

- A story that fetches an outside host now fails in every kit, also when the kit routes nothing. The failure names the address. Start a `fakeHttpService` for the host in the kit's `create` and route the host to it with `routeOutbound`. Requests to the machine itself still work.

## 0.72.0 - 2026-12-22

### Added

- `phoneTheme` from `client/phoneTheme.ts` turns the phone light or dark in a story.

### Changed

- The kit guide shows how a kit shares one host between the stories of a spec file.

### Fixed

- A story no longer fails now and then with React's `not wrapped in act(...)` warning after an earlier story in which a page threw.
- `httpVisitor` keeps the `fetch` it had when it started, so a story can give its page the visitor's requests as the global `fetch`.
- `outcomes` no longer lets an expected `{}`, or another object without fields such as a `URL` or a regular expression, match any value, and an expected object no longer matches a list. A row that turns red was proving nothing: expect the value that is really there.
- A story no longer fails now and then with React's `not wrapped in act(...)` warning because of a story in an earlier file.

### Breaking

- `storyKit` no longer takes `outboundPassthrough`, and `routeOutbound` no longer takes `{ passthrough: true }`. A story with outbound routes never reaches a real outside host. Give each host that the story calls a route to a fake server.

## 0.71.0 - 2026-12-22

### Changed

- The function in a row of `outcomes` may return a plain value as well as an Effect, so `() => text()` works like `() => savedNotes()`.
- When a kit fails to start because `window` is not defined, the failure says to name the test file `*.dom.spec.ts`.
- The README is now a short guide to read before you write a story. Kits, time, HTTP, pages and traces each have their own page in the package's `docs/`.

### Breaking

- `memberScreens` and `MemberScreen` are gone. Give each person their own `httpVisitor`, `render` and `screenDriver`, and open the dialog of one person at a time, because a driver finds every open dialog in the document.
- `mountApp` is gone. Create the app in the kit's `create`, then `yield* render(<App app={app} />)` from `client/adapters/react.ts`.
- `untilAtom` and `AtomFailed` are gone. Wait with `until(AtomRegistry.toStream(registry, atom), matches, { name })`.
- `lineSignals` is gone. Wait with `until` over the child process's native output stream, as in `child.stdout.pipe(Stream.decodeText, Stream.splitLines)`.
- `genreTags` and `GenreTag` are gone, and a kit no longer tags its stories. Remove `tags: genreTags(...)` from the Vitest config and choose a kit's stories by name, as in `-t "Bakery Story: "`.
- `captureReactWarnings`, `ReactWarnings` and `ReactWarningsReadout` are gone. A page story fails on every React warning, so fix the warning. For an error that the story expects, pass `yield* expectCaughtError(matches)` as the root's `onCaughtError`.
- `greaterThan` is gone. Use `atLeast` with the next number.
- `screenDriver` no longer takes `loadingTimeoutMs`. A wait still lasts up to 10 seconds while the page is loading; pass `timeout` to the one wait that needs another limit.
- `describeSpan` is no longer exported. Read the same words from `spansNamed(name)` of a `spanRecorder`.

## 0.70.0 - 2026-12-22

### Added

- a row of `outcomes` takes a value that the story already holds: `["bob's answer", answer, "unauthorized"]`. A function in that place is still a readout that runs when its row starts. `() => Effect.succeed(value)` keeps working; replace it when you touch the story.

### Changed

- When a story fails, `fakeHttpService` names the request that a scripted `drop` or `reset` ended, as in `fake HTTP dropped GET /pulls/7`.

### Breaking

- `fakeHttpService` has no `fault` for a request that already waits. Script the failure first and hold the route: `scriptFault("pull", { kind: "drop" })`, then `hold("pull")`. The request waits and fails when you release it.
- `releaseOnArrival` is gone. Wait for the request with `until(api.received, (request) => request.path === "/token", { name: "token request" })`, then `yield* held.release`.
- `scriptFault` has no `phase`. A scripted failure always replaces the route's `reply`. For a failure after the work is done, do the work in the failure's own reply: `{ kind: "status", reply: (request) => { save(request); return { status: 503 }; } }`.
- A route has no `pages`. Return the page from `reply`, in the format of the API you fake: `reply: ({ query }) => ({ body: pages[Number(query.get("page") ?? "1") - 1] ?? [] })`.
- `fakeHttpService` takes no `tell`. Call `api.narrate(story.tell)` in the kit's `verbs`.

## 0.69.5 - 2026-12-22

### Changed

- Update `@shivaedev/contract` from 0.69.2 to 0.70.0.

## 0.69.4 - 2026-12-22

### Changed

- Update `@shivaedev/command` from 0.4.0 to 0.4.1.
- Update `@shivaedev/contract` from 0.69.1 to 0.69.2.
- Update `@shivaedev/test` from 0.21.0 to 0.21.1.
- Update `@shivaedev/test-sql` from 0.31.5 to 0.31.6.

## 0.69.3 - 2026-12-21

### Fixed

- an `outcomes` call whose wrong row sits beside a row that a matching `expect.objectContaining` or `expect.arrayContaining` checks reports the labelled diff instead of failing with "Maximum call stack size exceeded" while Vitest prints the difference.

## 0.69.2 - 2026-12-21

### Changed

- Update `@shivaedev/contract` from 0.69.0 to 0.69.1.
- Update `@shivaedev/test-sql` from 0.31.4 to 0.31.5.

## 0.69.1 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.

## 0.69.0 - 2026-12-15

### Added

- `domHistoryAddresses()` returns the addresses of the document's history entries before the current one.

## 0.68.1 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.67.0 to 0.68.0.

## 0.68.0 - 2026-12-14

### Added

- `domHistoryIndex()` from `@shivaedev/test-story/server/adapters/domHistoryIndex.ts` says how many entries the document's history holds before the current one.

## 0.67.3 - 2026-12-14

### Changed

- Update `@shivaedev/contract` from 0.66.3 to 0.67.0.

## 0.67.2 - 2026-12-14

### Fixed

- A DOM story no longer stops at its test timeout, before its first step, when a document request left over from the story before fails while the window is being cleared. A common source is an app's browser trace export, which is retried after the story's host has stopped. A document request that fails, for example because its host refuses the connection, no longer leaves happy-dom's `waitUntilComplete` waiting forever.

## 0.67.1 - 2026-12-13

### Changed

- Update `@shivaedev/contract` from 0.66.2 to 0.66.3.
- Update `@shivaedev/test-sql` from 0.31.3 to 0.31.4.

## 0.67.0 - 2026-12-10

### Added

- `httpVisitor` exposes `protocol`, the page's RPC protocol Layer over WebSocket through the visitor's edge, carrying the cookies it holds, its public Host and its Origin. Give it to `makeClient` or `clientApp` as `protocol`, or to `browserReads`, so a screen kit hands its client the visitor's session instead of a `cookie` header.

### Fixed

- A visitor's RPC socket, from `rpc(group)` or `protocol`, keeps its pings and their timeout on live time, so a story that advances its clock with a page open no longer drops the socket with `SocketReadError: ping timeout`.

### Breaking

- `browserReads` takes the page's `protocol` Layer in place of `url`, `headers` and `webSocketConstructor`. Open an `httpVisitor` on the app, seed its cookies with `visitor.seedCookies(account.cookies)` and pass `protocol: visitor.protocol`; a kit that instruments its own sockets passes its own `RpcClient.layerProtocolSocket` Layer.

## 0.66.0 - 2026-12-10

### Added

- The HTTP visitor has `seedCookies(cookies)`, which puts cookies a kit minted, such as the `cookies` from `@shivaedev/test-kits`' `mintUser`, `signedInUser` or `signInAgain`, into the visitor's jar, so its next request sends a minted session like one the app set at sign-in.
- The HTTP visitor has `follow(upstream)`, which points its edge at a host's new address after the host restarts on another port. The visitor keeps its public URL and its cookies.

### Changed

- The HTTP visitor presents its public host as `Host`, and its public origin as `Origin` on every request except `GET` and `HEAD`, so its requests pass the app's own same-origin check served locally and deployed behind a proxy.

### Breaking

- The HTTP visitor's `rpc(group)` now speaks Effect RPC over a WebSocket at the host's `/rpc`, opened with the visitor's cookies, public host and `Origin`, like the app's own client for live changes. The host must serve RPC with the WebSocket protocol, and the socket keeps the cookies it was opened with, so a `Set-Cookie` on an RPC answer no longer reaches the jar; open a new client after signing in again. Kits that built a WebSocket client with a hand-made cookie header use `visitor.rpc(group)` instead.

## 0.65.0 - 2026-12-10

### Added

- The HTTP visitor from `httpVisitor` has a `cookies()` readout that returns the cookies it holds at the story clock's current time, each with its name, decoded value, domain, path and `httpOnly`, `secure` and `sameSite` flags. A kit no longer needs its own cookie jar to see what a visitor holds.
- The HTTP visitor has `rpc(group)`, which returns an Effect RPC client for the group whose calls go out through the visitor's own request path, so they carry its cookies, public host and scheme through its edge. A kit no longer hand-writes a fetch bridge to call RPC as a visitor.

## 0.64.0 - 2026-12-09

### Added

- The screen driver's `fieldError({ label })` reads the error a native field shows: the visible text its `aria-errormessage` names while it is invalid, otherwise its accessible description. A kit that found the field's error through its label's `for` attribute can delete that lookup.

## 0.63.0 - 2026-12-09

### Added

- `logRecorder` gives each recorded line the `spanId` of the span it was written in and the labels and start times of its Effect log spans as `logSpans`.
- `logRecorder`'s `untilLogged(matches, { name, timeout })` waits up to a live-time deadline until a recorded line matches, ends at once with a matching line that is already recorded, and fails with `SignalNotReceived` when the recorder's scope closes first. A kit that must act the moment a line is logged uses it instead of a logger of its own.
- `randomDraw(draw)` from `server/randomDraw.ts` is a Layer of Effect's `Random` whose every double draw is `draw`, so a story can state the exact waits of a jittered schedule. `nextIntBetween`, `nextBetween`, `nextBoolean`, `choice` and `shuffle` read the double draw, so they read `draw` too; only `Random.nextInt` still draws from the `Random` it replaces.
- Every screen driver verb except `dialog` takes a label target, `{ label: "Password" }`, which reaches one visible native input, textarea or select by its computed accessible name and ignores buttons and other elements that share it. It reaches password, date and time inputs, which have no ARIA role, so a kit no longer looks up a label's `for` id. A missing, hidden or ambiguous label fails with its match count.
- `inServerRender(effect)` from `@shivaedev/test-story/server/domDocument.ts` resets React's contexts after a kit renders the server's markup in the story's process, so the browser render that follows in the same story reports no second renderer.
- `reactAct` from `@shivaedev/test-story/client/reactAct.ts` is React's `act` with the act environment set only while it runs.

### Breaking

- A role and name target no longer reaches a native input, textarea or select; it fails at once, without waiting out `find`'s or `gone`'s budget, with a help line that names the field's label. Replace `find({ role: "textbox", name: "Email" })`, `pressKey({ role: "textbox", name: "Email" }, key)` and other role and name targets for native form controls with `{ label: "Email" }`. Role and name targets for every other element, including custom `role="combobox"` or `role="checkbox"` buttons, are unchanged.
- The field verbs `enter`, `value`, `select`, `selection`, `focus` and `blur` take a selector or a label target only, typed as `ScreenFieldTarget`. Replace `enter({ role: "textbox", name: "Email" }, value)` with `enter({ label: "Email" }, value)`; a regular expression name becomes a regular expression label.
- every DOM story now fails when it logs any console error, when an error boundary catches an error it did not declare, when an error it declared never arrives, or when it leaves `console.error` replaced. Declare an expected boundary error with `yield* expectCaughtError(matches)` from `@shivaedev/test-story/server/consoleErrorGuard.ts`, an Effect that reads the story's guard, and pass the handler it returns as the root's `onCaughtError`. To migrate, replace `expectNoReactWarnings().expectCaughtError(matches)` with that handler. Better Auth logs a failed sign-in through its default logger, so an app's DOM stories that drive a failed sign-in against an in-process host now fail until the app's test host disables that logger with `logger: { disabled: true }` or routes it away from `console.error`.
- `expectNoReactWarnings()` is removed from `@shivaedev/test-story/client/adapters/react.ts`. To migrate, remove it; every DOM story is guarded.
- the capture from `captureReactWarnings` no longer has `expectCaughtError`, which accepted a declared error without checking that it arrived. To migrate, declare the error with `yield* expectCaughtError(matches)` from `@shivaedev/test-story/server/consoleErrorGuard.ts`.
- React's `IS_REACT_ACT_ENVIRONMENT` is true only while test-story's `act`, a rendered view's `render` and `unmount`, or the new `reactAct` run, the way React Testing Library sets it, so an update a live screen receives between steps draws no missing-`act` warning. To migrate, delete the kit code that sets the flag and call `reactAct` from `@shivaedev/test-story/client/reactAct.ts` wherever a kit called React's `act`, including the screen driver's `act` option; React's own `act` called while the flag is unset logs a console error that fails the story.
- every DOM story starts and ends on a blank document at the environment's address, with the document requests and timers an earlier story left aborted, `localStorage` and `sessionStorage` cleared, and every React context back at its default value with no renderer mark. A story no longer sees the page, address, storage or pending document work an earlier story or test file left in the shared window, a context read outside its provider no longer returns a value a server render left behind, and a browser render after a server render on the same worker no longer warns about multiple renderers. To migrate, load the page inside each story instead of once in a kit module.

## 0.62.0 - 2026-12-08

### Breaking

- a story fails when Effect's default logger prints `Unhandled error in atom finalizer` while it runs or while its scope closes, and the failure shows the first logged error. Effect logs that line and carries on, so these stories passed before. Migration: fix the atom whose finalizer fails, most often one that reads an atom after its registry was disposed; the errors that `@shivaedev/contract`'s queries logged are fixed in this release.

## 0.61.0 - 2026-12-08

### Added

- `logRecorder` from `server/logRecorder.ts` records a story's log lines with their level, message, cause, annotations and trace id, and stops recording when the story's scope closes, like `spanRecorder`. Its `layer` installs the recording logger; it leaves the minimum log level to the kit.

## 0.60.0 - 2026-12-08

### Added

- `withControlledDate(effect, now?)` in `server/adapters/withControlledDate.ts` points JavaScript `Date` at the story's Clock while the wrapped effect runs, for libraries that read dates outside Effect. `spanRecorder` gains an `attributeValues()` readout.

## 0.59.1 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.2.0 to 0.3.0.
- Update `@shivaedev/contract` from 0.63.1 to 0.64.0.
- Update `@shivaedev/test-sql` from 0.31.0 to 0.31.1.

## 0.59.0 - 2026-12-08

### Breaking

- `isolatedGit(cwd, args, handed?)` moved from `server/adapters/isolatedGit.ts` to `server/isolatedGit.ts` and is now an Effect that runs git through `@shivaedev/command`. It succeeds with `{ exitCode, stderr, stdout }` whatever the exit code and requires `ChildProcessSpawner`. Import it from `@shivaedev/test-story/server/isolatedGit.ts`, `yield*` it in the kit, read `exitCode` where you read `status`, and give the kit `NodeServices.layer` from `@effect/platform-node` as its `layer`. `GitRun` is gone; use `CommandResult` from `@shivaedev/command/runCommand.ts`. `isolatedGitCommand` and `isolatedGitEnvironment` move to the same module unchanged.

## 0.58.0 - 2026-12-08

### Added

- a story declared through `kit.it.runIf` with an unmet requirement is skipped and writes `<story name> skipped: <requirement>` to stderr.

### Breaking

- `screenDriver` no longer takes `history`. Delete it; `navigatedAway` waits for the document's location only. To check where a router on a memory history went, read that history's location in the kit after `settle()`.
- `@shivaedev/test-story/server/screenNavigation.ts` no longer exports `ScreenHistory` or `screenLocations`, and `screenNavigation` no longer takes a `history` argument. Delete those imports and the argument.
- the stderr notice adapter `announce` moved from `@shivaedev/test-story/server/adapters/announce.ts` to `@shivaedev/test/adapters/announce.ts`.
- a story kit's `runIf` option and `kit.it.runIf` take only a requirement `{ configured, requirement }`; a boolean no longer compiles. A kit gated on a PostgreSQL URL passes the whole `postgresTestUrl(name)` result: replace `const { url, configured } = postgresTestUrl("TEST_DATABASE_URL")` and `runIf: configured` (or `runIf: url !== undefined`) with `export const testDatabase = postgresTestUrl("TEST_DATABASE_URL")`, read `testDatabase.url` where you read `url`, and pass `runIf: testDatabase`. A kit that already passes `runIf: testDatabase` with `testDatabase = postgresTestUrl(...)` needs no change. Any other boolean becomes an object that says what to do, such as `runIf: { configured: process.getuid?.() === 0, requirement: "run it as root" }`.
- `kit.it.skipIf` is gone. Replace `kit.it.skipIf(condition)` with `kit.it.runIf({ configured: !condition, requirement: "<what is missing>" })`.
- `RunRequirement` moved from `@shivaedev/test-story/server/runCondition.ts` to `@shivaedev/test/types.ts`; import it with `import type { RunRequirement } from "@shivaedev/test/types.ts"`.
- `RunCondition` (`boolean | RunRequirement`) is deleted from `@shivaedev/test-story/server/runCondition.ts`; use `RunRequirement`.
- `composedCondition` in `@shivaedev/test-story/server/runCondition.ts` is now `composedRequirement`; it takes `readonly (RunRequirement | undefined)[]` and returns the first unmet requirement or `undefined`. `kitRuns` and `skipNotice` there take `RunRequirement | undefined` instead of `RunCondition | undefined`.

## 0.57.0 - 2026-12-07

### Added

- `spanRecorder` gives `whenSpanEnds(matches)`, which waits until the first recorded span that matches has ended.

## 0.56.0 - 2026-12-07

### Added

- `screenDriver` takes an optional `history`, any object with `location.href` and `subscribe`, such as TanStack's `createMemoryHistory` result. `navigatedAway(path)` then also completes when the app's router reaches the path on that history, so a story waits for a route change on a memory history the same way it waits for a document redirect. Its timeout names the router's location too.
- `spanRecorder` from `server/spanRecorder.ts` acquires an in-memory tracer for a story's Scope and gives `names()`, `paths()` and `spansNamed(name)` readouts plus `describeSpan`. Recording stops when the acquiring Scope closes.

## 0.55.0 - 2026-12-07

### Added

- `@shivaedev/test-story/client/adapters/react.ts` exports `renderScoped`, which renders a node in the current Scope and unmounts it when the Scope closes.
- A story kit's `runIf` also takes a requirement `{ configured, requirement }`, such as the result of `postgresTestUrl(name)`. When it is unmet, the kit skips its stories and prints one line per kit, such as `app skipped: set TEST_DATABASE_URL to run it against PostgreSQL`. Pass the whole result, `runIf: postgresTestUrl("TEST_DATABASE_URL")`, instead of its `configured` boolean to get the notice; a boolean still skips silently.
- `Rendered.render(node, { transition: true })` renders inside React's `startTransition`.
- `act(effect)` from `@shivaedev/test-story/client/adapters/react.ts` runs an Effect inside React's `act`.

### Changed

- `fakeHttpControls` exposes a route's hold as `holdEntry` instead of a Promise-returning `pause`; the fake HTTP adapter pauses on it itself.

### Fixed

- `fakeHttpService` refuses a route whose `:name*` rest parameter comes before the last segment when it is acquired, with a message naming the route, instead of serving a route that never matches.
- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- `render` from `@shivaedev/test-story/client/adapters/react.ts` returns an Effect that needs a `Scope` instead of a Promise, and the scope unmounts the view when it closes. Replace `yield* Effect.acquireRelease(Effect.promise(() => render(node)), (view) => Effect.promise(view.unmount))` with `yield* render(node)`.
- `Rendered.render(node)` returns an Effect instead of a Promise: replace `yield* Effect.promise(() => view.render(node))` with `yield* view.render(node)`, and `await view.render(node)` inside an async block with a `yield*` in an Effect.
- `Rendered.unmount` is an Effect instead of a function that returns a Promise: replace `Effect.promise(view.unmount)` and `await view.unmount()` with `yield* view.unmount`. It is idempotent, so a kit that unmounts mid-story can still let the scope release the view. The `unmount` of `mountApp`'s result changes the same way.
- `renderScoped` is removed from `@shivaedev/test-story/client/adapters/react.ts`, because `render` now renders in the current Scope and unmounts when it closes. Replace `yield* renderScoped(node)` with `yield* render(node)`.

## 0.54.0 - 2026-12-07

### Added

- `otlpReceiver()` returns `flushHost`, an Effect that flushes an application host's own OTLP exporter when provided the context the host was built into, `receiver.flushHost.pipe(Effect.provideContext(context))`, and returns once its exports reached the receiver. A context without an exporter fails with advice to set `OTEL_EXPORTER_OTLP_ENDPOINT`.

## 0.53.1 - 2026-12-07

### Changed

- The screen driver's `navigatedAway(destination)` also accepts a same-site path such as `/sign-in`, resolved against the page's URL, so a story waits for a redirect made outside React, such as Better Auth assigning `location.href`.

### Fixed

- a `domPage` counts only requests to the page's own origin as pending. Server work in a DOM story shares the global fetch, so a job's request to a held fake provider no longer keeps the page's `settle()` waiting.

## 0.53.0 - 2026-12-07

### Breaking

- `domNavigate(url?)` from `server/adapters/domNavigate.ts` returns an Effect instead of a Promise. Replace `Effect.promise(() => domNavigate(url))` with `domNavigate(url)`, and `await domNavigate(url)` inside `Effect.promise` with `yield* domNavigate(url)`. Without a URL it loads the location the window has when the Effect runs, so it can follow a step that moved the location.
- The internal adapters `visitHttp`, `installOutbound` and `fakeHttpSend` return Effects. `visitHttp` no longer takes an `AbortSignal`, because the Effect supplies its own interruption signal; `fakeHttpSend`'s Promise form is now `fakeHttpRespond`.

## 0.52.12 - 2026-12-07

### Changed

- Update `@shivaedev/contract` from 0.59.3 to 0.59.4.

## 0.52.11 - 2026-12-07

### Changed

- Update `@shivaedev/test-sql` from 0.26.4 to 0.26.5.

## 0.52.10 - 2026-12-06

### Changed

- Update `@shivaedev/contract` from 0.59.2 to 0.59.3.
- Update `@shivaedev/test` from 0.18.0 to 0.18.1.
- Update `@shivaedev/test-sql` from 0.26.3 to 0.26.4.

## 0.52.9 - 2026-11-22

### Changed

- Update `@shivaedev/contract` from 0.59.1 to 0.59.2.
- Update `@shivaedev/test-sql` from 0.26.2 to 0.26.3.

## 0.52.8 - 2026-11-22

### Changed

- Update `@shivaedev/test-sql` from 0.26.1 to 0.26.2.

## 0.52.7 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.59.0 to 0.59.1.

## 0.52.6 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.58.0 to 0.59.0.

## 0.52.5 - 2026-11-21

### Changed

- Update `@shivaedev/test-sql` from 0.26.0 to 0.26.1.

## 0.52.4 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.57.0 to 0.58.0.

## 0.52.3 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.56.0 to 0.57.0.

## 0.52.2 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.55.0 to 0.56.0.

## 0.52.1 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.54.1 to 0.55.0.

## 0.52.0 - 2026-11-21

### Added

- each `MemberScreen` from `memberScreens` carries a `cookie` header value built from the member's seeded cookies, so a client that opens a socket can sign in as that member.

## 0.51.0 - 2026-11-21

### Fixed

- `fakeHttpService` no longer sends `content-type: application/json` on a reply without a `body` or `chunks`, such as `{ status: 204 }`, so a client that picks its parser from the content type no longer fails to parse the empty body as JSON. A route that names its own content type still sends it, and replies with a `body` or `chunks` keep the JSON default.

### Breaking

- import from `@shivaedev/test-story/server/assertOutcomes.ts` instead of `@shivaedev/test-story/server/adapters/assertOutcomes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-story/server/documentRedirect.ts` instead of `@shivaedev/test-story/server/adapters/documentRedirect.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-story/server/outcomeMatchers.ts` instead of `@shivaedev/test-story/server/adapters/outcomeMatchers.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-story/server/screenAccessibility.ts` instead of `@shivaedev/test-story/server/adapters/screenAccessibility.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-story/server/screenDialogs.ts` instead of `@shivaedev/test-story/server/adapters/screenDialogs.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-story/server/screenLoading.ts` instead of `@shivaedev/test-story/server/adapters/screenLoading.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-story/server/screenMutations.ts` instead of `@shivaedev/test-story/server/adapters/screenMutations.ts`, which moved out of `adapters/`.
- import from `@shivaedev/test-story/server/screenNavigation.ts` instead of `@shivaedev/test-story/server/adapters/screenNavigation.ts`, which moved out of `adapters/`.

## 0.50.2 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.52.0 to 0.53.0.
- Update `@shivaedev/test-sql` from 0.25.5 to 0.25.6.

## 0.50.1 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.51.0 to 0.52.0.

## 0.50.0 - 2026-11-20

### Breaking

- `recordedSignals()` from `server/recordedSignals.ts` returns an Effect that builds the record, and `fakeHttpSignals` from `server/fakeHttpSignals.ts` is an Effect instead of a function: yield both. `screenMutations` from `server/adapters/screenMutations.ts` takes the `Queue` it offers each change to instead of a callback.

## 0.49.1 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.49.0 to 0.50.0.
- Update `@shivaedev/test-sql` from 0.25.4 to 0.25.5.

## 0.49.0 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- an OTLP span that succeeded arrives with status code 0 (unset) instead of 1 (ok), because Effect 4.1.4's OTLP tracer leaves the status of successful spans unset.

### Breaking

- a watched clock publishes its sleep starts as `sleepStarts` instead of `sleeps`. Effect 4.1.4 keeps its TestClock sleep queue in the instance field `sleeps`, so the watched clock no longer writes a field of that name. Rename `clock.sleeps` to `clock.sleepStarts` where a kit reads `watchedClock`'s stream.

## 0.48.1 - 2026-11-19

### Changed

- Update `@shivaedev/contract` from 0.47.0 to 0.48.0.
- Update `@shivaedev/test-sql` from 0.25.2 to 0.25.3.

## 0.48.0 - 2026-11-18

### Added

- A screen driver has a `sync` option and a `sync()` verb for a write the screen's client did not make. The verb runs the supplied Effect inside the renderer's `act`, then settles the screen, so the next readout shows every change committed before it. Without the option it fails with `MissingScreenSync` from `@shivaedev/test-story/server/screenDriver.ts`.

### Breaking

- The screen driver's `withLiveAnswer`, `LiveAnswerSignal` from `server/LiveAnswerSignal.ts` and `nextLiveAnswer` are removed. After the story's own command, call `settle()`: with `activityScreenSignal(clientActivity(client))` as the driver's `activity` it returns once the command is reflected. After a write the client did not make, pass `sync: screenSync(client, view.registry)` to the driver and call `sync()`. A verb such as `screen.withLiveAnswer(liveAnswers(view.registry, "the notes list", api.list.query()), screen.submit())` becomes `screen.submit()` followed by `screen.settle()`. Both waits need a host that confirms commands. The application host does. Against a hand-built native host that confirms nothing, a command still counts as reflected at its reply; give such a host the command guard and the sync command, as the starter's `src/modules/notes/test-support/clientHost.ts` does.

## 0.47.3 - 2026-11-18

### Changed

- Update `@shivaedev/contract` from 0.45.0 to 0.46.0.
- Update `@shivaedev/test-sql` from 0.25.1 to 0.25.2.

## 0.47.2 - 2026-11-18

### Changed

- Update `@shivaedev/contract` from 0.44.0 to 0.45.0.
- Update `@shivaedev/test-sql` from 0.25.0 to 0.25.1.

## 0.47.1 - 2026-11-11

### Changed

- Update `@shivaedev/test-sql` from 0.24.9 to 0.25.0.

## 0.47.0 - 2026-11-11

### Added

- `isolatedGit(cwd, args, handed?)` from `@shivaedev/test-story/server/adapters/isolatedGit.ts` runs git for a story kit without the developer's global or system git configuration and without the `GIT_DIR`, `GIT_INDEX_FILE`, `GIT_CONFIG_PARAMETERS`, author and committer variables that a git hook running the tests exports. Variables a kit hands it apply after the isolation. `isolatedGitCommand(command, handed?)` and `isolatedGitEnvironment(handed?)` give the same isolation to a program under test as an `env` command line or as environment variables.
- `rpcSocketHost(group, handlers)` from `server/rpcSocketHost.ts` serves an RPC group over a real WebSocket on loopback for live-update stories. A story can drop or pause the open sockets, hold or refuse the next handshakes and wait for each handshake that arrives.
- The screen driver's `withLiveAnswer(answers, action, { timeoutMs }?)` runs an action and returns once a named live query has answered after it, so a screen story can read a result that reaches the screen as a server push after the command has settled, or after another viewer's write. When no answer arrives, the verb fails with `SignalNotReceived`, which names the query.

### Breaking

- The screen driver no longer has `nextLiveHint()`, and `MissingClientActivity` is gone. Replace a fork of `driver.nextLiveHint()` before an action and a join after it with `driver.withLiveAnswer(liveAnswers(view.registry, "the notes list", client.api.list.query()), action)`, naming the query that shows the change. `ScreenDriver` takes one type parameter: change `ScreenDriver<E, THintError>` to `ScreenDriver<E>`. `ScreenSignalState` no longer has `hints`.

## 0.46.1 - 2026-11-10

### Changed

- Update `@shivaedev/contract` from 0.43.4 to 0.43.5.

## 0.46.0 - 2026-11-08

### Breaking

- Move `@shivaedev/test-story/server/domNavigate.ts` to `@shivaedev/test-story/server/adapters/domNavigate.ts`, `@shivaedev/test-story/server/seed.ts` to `@shivaedev/test-story/server/adapters/seed.ts` and `@shivaedev/test-story/server/start.ts` to `@shivaedev/test-story/server/adapters/start.ts`; update imports to the new paths.

## 0.45.6 - 2026-11-08

### Changed

- Update `@shivaedev/contract` from 0.43.3 to 0.43.4.
- Update `@shivaedev/test-sql` from 0.24.7 to 0.24.8.

## 0.45.5 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.2 to 0.43.3.

## 0.45.4 - 2026-11-07

### Changed

- Update `@shivaedev/test-sql` from 0.24.6 to 0.24.7.

## 0.45.3 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.1 to 0.43.2.
- Update `@shivaedev/test-sql` from 0.24.5 to 0.24.6.

## 0.45.2 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.0 to 0.43.1.
- Update `@shivaedev/test` from 0.17.0 to 0.17.1.
- Update `@shivaedev/test-sql` from 0.24.4 to 0.24.5.

## 0.45.1 - 2026-11-07

### Changed

- Update `@shivaedev/test-sql` from 0.24.3 to 0.24.4.

## 0.45.0 - 2026-11-06

### Breaking

- Browser observers receive pushed query updates. Replace `heardKeys` assertions with delivered values or rendered screens; `hints` and `watchHints` now observe `Result`, `Unchanged` and `QueryReadDenied`.

## 0.44.2 - 2026-11-06

### Changed

- Update `@shivaedev/test-sql` from 0.24.2 to 0.24.3.

## 0.44.1 - 2026-11-06

### Changed

- Update `@shivaedev/contract` from 0.41.0 to 0.42.0.

## 0.44.0 - 2026-11-06

### Fixed

- Capture call-site stack text immediately so told story lines do not retain released values through V8 stack frames. Failing stories still report the spec's file and line.

### Breaking

- Call-site metadata is now `string | undefined` instead of `Error`: `callSite()`, `TraitPart.site`, `Narration.at`, `Narration.sites` and `Narration.tellAt` use stack text directly. Consumers of these low-level exports must replace `.stack` reads with the stored value and pass stack text instead of an `Error` to `tellAt`. Story kits using `story.tell`, `kit.trait` and `story.runUntil` need no changes.

## 0.43.0 - 2026-11-06

### Breaking

- Screen drivers using the default contract activity signal wait for commands and first query results. Use `activityScreenSignal(activity, isClientIdle)` for stories that need full finite-work settling, and start `nextLiveHint()` before the outside write when waiting for a live change.

## 0.42.1 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.39.0 to 0.40.0.
- Update `@shivaedev/test-sql` from 0.24.0 to 0.24.1.

## 0.42.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. Stories get the `effect/crypto` services of `NodeCrypto.layer` with a seeded `SecureRandom` instead of `TestCrypto`. Kits that named `Crypto.Crypto` use `StoryCrypto` from `server/storyIt.ts`.

## 0.41.0 - 2026-11-05

### Breaking

- Story kits and per-story options no longer accept `clock: "live"`. Remove that option to use the controlled clock, or supply a UTC `DateTime` to pin its start. Advance elapsed time through kit verbs using `TestClock.adjust` or `passes`, drive any outside engine's clock too, and await the engine's completion signal. Type shared story options with `StoryTestOptions` from `@shivaedev/test-story/server/storyOptions.ts`.
- Replace `server/internal/` with `server/` in module imports, including imports of its adapters.

## 0.40.0 - 2026-11-05

### Added

- `untilAtom` waits for a matching native atom value through its registry subscription and reports `AtomFailed` with the signal name and cause when an AsyncResult atom fails.
- Screen drivers accept a watched `clock` to advance registered sleeps inside the renderer's `act` while waiting for completion. Debounced searches settle without real waits or a duration in the kit verb.

## 0.39.2 - 2026-11-04

### Changed

- Update `@shivaedev/test-sql` from 0.21.1 to 0.21.2.

## 0.39.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.39.0 - 2026-11-04

### Added

- `browserReads` exposes `heardKeys()` with every key from received change hints, preserving delivery order and repeats across session sockets.
- `domFetch` exposes a native `pending` stream on the returned fetch so screen drivers can wait for all document requests, including overlapping calls and cancellation.

## 0.38.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.37.1 - 2026-11-04

### Changed

- Update `@shivaedev/contract` from 0.34.0 to 0.35.0.
- Update `@shivaedev/test-sql` from 0.18.2 to 0.19.0.

## 0.37.0 - 2026-11-04

### Added

- `story.restart(traits)` starts another engine from the same kit and returns its verbs and story, keeping earlier engines readable in the test Scope.
- `story.apply(traits)` applies traits mid-story in stage order, including after hooks and readable trait refusals.

### Fixed

- Capture every started engine before story Scope cleanup when a story fails.
- Failure reports without an inspect hook print a bounded engine summary without traversing the whole Effect Context or invoking custom inspectors and getters.

## 0.36.1 - 2026-11-03

### Changed

- Update `@shivaedev/contract` from 0.33.0 to 0.33.1.
- Update `@shivaedev/test-sql` from 0.18.0 to 0.18.1.

## 0.36.0 - 2026-11-03

### Fixed

- Observe screen mutations through the mounted root's own window, including bundle pages in a separate window.

### Breaking

- Move the Node HTTP, OTLP wire decoding and synchronous failure-reporting bridges into adapters. Replace imports from `@shivaedev/test-story/server/internal/<module>.ts` with `@shivaedev/test-story/server/adapters/<module>.ts` for `callSite`, `engineSnapshot`, `failureReport`, `fakeHttpAnswer`, `fakeHttpReceive`, `fakeHttpSend`, `loopback`, `otlpProtobuf` and `otlpWire`.
- Make `fakeHttpGates(...).make(...)` return an Effect. Callers importing this internal helper must yield the returned Effect to create a hold. The public `fakeHttpService` controls keep their existing Effect interface and defect messages.

## 0.35.0 - 2026-11-03

### Added

- `server/captureOutcome.ts` provides `captureOutcome` for Effects and `renderOutcome` for Exits, with package-owned renderers for success, expected failure, defect and interruption.
- OTLP receiver errors include `service` from the export resource's `service.name`, or `undefined` when absent.
- Screen drivers narrate and perform focus, blur, key presses with modifiers, and pointer/mouse hover through the renderer's act adapter. The selection readout returns a native select's chosen value and its option values and labels. All verbs use the existing target lookup and fail for missing controls.
- Screen drivers accept a ScreenSignal projection of ClientActivity in `activity` and a completion signal in `transport`, waiting for these and application `pending` work to finish together.
- `mountApp({ create, render })` acquires each story's application, React root and atom registry in Scope without resetting modules.
- Stage `after` hooks can return a native Effect Context to provide services to later stages and the story body, including application startup and scoped teardown.

### Fixed

- `exportsSecret` also detects URL-encoded and form-encoded secrets in received exports.
- Screen verbs refuse targets detached from the document, including retained scopes after a React rerender, and name the detached target in the failure.
- Preserve the story failure report when writing a large engine snapshot fails, and include the filesystem error in the snapshot section.
- Quote rerun command paths and test names for the shell while preserving literal test-name matching.

### Breaking

- Screen drivers accept the generic `ScreenSignal` from `server/screenSignal.ts` instead of contract activity directly. Replace `pending: clientActivity(client)` with `pending: activityScreenSignal(clientActivity(client))`; boolean pending streams and callbacks are unchanged. Screen signal states contain `pending: boolean` and a monotonic `hints: number`.
- Move the React rendering and warning helpers to `@shivaedev/test-story/client/adapters/react.ts`. Replace imports from `@shivaedev/test-story/client/react.ts` with this path.
- Move the DOM environment, member screens and cookie setup into server adapters. Replace `@shivaedev/test-story/server/domEnvironment.config.ts`, `@shivaedev/test-story/server/memberScreens.ts` and `@shivaedev/test-story/server/seedCookies.ts` with the corresponding `@shivaedev/test-story/server/adapters/` paths, including Vitest environment configuration. Story actions and expectations stay the same.
- Remove `eventually` from `@shivaedev/test-story/client/react.ts`. Move story waits into kit verbs that await engine completion signals. For React results, supply the application's pending stream to `screenDriver`, await `settle()`, then assert on its readouts.

## 0.34.0 - 2026-11-02

### Added

- Fake HTTP services expose replaying `received` and `completed` Effect streams so stories can wait independently for each request's arrival and response completion, separately from abandonment.
- Add scoped HTTP visitors with separate cookie jars and forwarding proxies. Stories can model a public HTTPS origin, retain app cookies, and present foreign Origin and forged forwarding headers over real HTTP.
- Read labelled element text with `labelledText(label)` and native table rows with `table(label)` in screen drivers.
- Scope a screen driver to a portal with `dialog(target)`. Member screens find body portals linked by their triggers' `aria-controls` while keeping other members' dialogs out of reach.

### Fixed

- Keep member screen dialog queries inside the member's root, including when the driver uses a child mount. Mount member portals inside `member.root` so their controls remain accessible to that member. Standalone screen drivers continue to find document portals.
- Compose outbound routes acquired in separate scopes. Each scope removes only its own registrations; the newest active route for a shared hostname wins, and closing it restores the earlier route.
- Subscription opening waits settle when a stream completes without a value, dies or disconnects, preserving answered subscriptions and tagged refusals.

### Breaking

- Held route replies and scripted status reply functions now compute at request arrival, before waiting for release. Move state changes that should affect the reply before sending the request, or use an immediate `fault` to replace a waiting reply at injection time.
- `screenDriver` with client activity now exposes `SignalNotReceived` from `nextLiveHint()` when the activity stream ends without a new hint. Handle this typed error from `@shivaedev/test-story/server/until.ts` instead of assuming the wait always succeeds. Subscription readouts include a `closed` state for streams that terminate before answering; consumers matching subscription states must handle `closed`.

## 0.33.0 - 2026-11-02

### Added

- Read exported secrets, traced SQL queries and reported errors from the fake OTLP receiver in stories.
- Build a scoped tracing layer with the tracer logger included, and flush buffered and in-flight spans to the receiver without stopping tracing.

### Changed

- Story kits and the Effect test adapter import native Effect submodules instead of whole barrels. Cookie windows, member windows, React mounting and OTLP decoding load when used; browser RPC imports use dedicated modules.
- App test workers reuse Node's on-disk compilation cache while keeping Vitest's file isolation.

### Fixed

- A timed-out DOM screen lookup closes its interrupted React `act()` scope before the story finishes, so later stories in the same file render and respond normally.
- Creation failures keep their original cause and name the story kit, the create phase and the rerun command. Cleanup failures evaluate asynchronous inspect hooks with the kit's services and print their state instead of serializing an Effect.

## 0.32.0 - 2026-11-01

### Added

- `domPage(url)` scopes global fetch URL resolution to an open DOM page and restores fetch and location when its scope closes. Pass its `pending` stream to `screenDriver` to wait for page fetches to resolve or reject.
- DOM `find` and `findText` keep waiting while the screen shows a visible loading status, `aria-busy="true"`, `Loading…` text or an open dialog. The normal 3-second budget extends to at most 10 seconds, configurable with `loadingTimeoutMs`. Explicit per-call timeouts remain hard deadlines; an idle screen keeps the usual timeout and target diagnostics.

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

## 0.31.4 - 2026-11-01

### Changed

- Update `@shivaedev/contract` from 0.30.0 to 0.30.1.

## 0.31.3 - 2026-11-01

### Changed

- Update `@shivaedev/test-sql` from 0.15.2 to 0.15.3.

## 0.31.2 - 2026-10-31

### Changed

- Update `@shivaedev/test-sql` from 0.15.1 to 0.15.2.

## 0.31.1 - 2026-10-31

### Changed

- Update `@shivaedev/contract` from 0.29.0 to 0.30.0.

## 0.31.0 - 2026-10-31

### Added

- Wait for child-process output with scoped `lineSignals` and `untilLine`, exported traces with the OTLP receiver's `untilSpan`, and unfinished HTTP connections with `fakeHttpService.untilAbandoned`. Each wait uses `until`, retains earlier observations, and reports the missing signal on failure.
- `watchedClock` publishes sleep starts from the native TestClock. Stories use it automatically with a test clock, wait for a matching sleep with `untilTimer`, and advance time while awaiting completion with `passes(interval, then)`.

## 0.30.0 - 2026-10-31

### Added

- `test-story` exports `lessThan`, `atMost`, `greaterThan` and `atLeast` from `server/adapters/outcomeMatchers.ts` for numeric bounds, including in nested expected values. Failure diffs show the bound and received value.
- Supply a native `Stream<boolean>` as the screen driver's `pending` signal to wake settlement and target searches when application work changes without a DOM mutation.
- Wait for visible text with `findText`, removal or hiding with `gone`, and a destination URL prefix with `navigatedAway`. Wait failures name their targets in the story report.
- Change native select controls with `select(target, value)` inside the renderer's `act` adapter.

### Changed

- The shared story-testing skill teaches ordered lazy outcomes, nested partial expectations and numeric bounds. Quality’s grouped-outcomes diagnostic recommends the ordered callback form.

### Fixed

- Reach portalled dialogs from the screen driver while keeping `within` scopes local, and find unnamed alerts by their visible text.
- Avoid holding `act` open between DOM mutations when no pending signal is supplied.

### Breaking

- `test-story` outcomes now takes an ordered list of `[label, () => readout(), expected]` rows. Migrate each `label: [readout(), expected]` object entry to a tuple and wrap its readout in a callback. Keep labels natural and put rows in their intended run order. Readouts are built only when their row starts. Expected objects match partially at every depth with native `toMatchObject` semantics; arrays retain length and order. Use a plain `expect(...).toEqual(...)` when exact object equality is required.
- Screen settlement and target searches react to DOM mutations instead of polling. Boolean pending samplers run on the initial check and mutations. Migrate samplers that complete work without a mutation to a pending stream. Target searches now wait for pending work to finish and for the target to render, with the existing timeout diagnostics.

## 0.29.0 - 2026-10-31

### Added

- Let story kit `inspect` hooks return Effects or generators to read engine state with the kit's services before its Scope closes, including in composed kits.
- Wait for native stream signals with `until` and `collectUntil`, using a live-time deadline without advancing the story clock. Missing signals fail with their name, last observation and actionable help.

### Breaking

- `screenDriver.text()` separates visible block elements and `<br>` with a newline when adjacent text has no whitespace, while preserving inline text. Update assertions that expected concatenated card titles, messages and actions to expect separated parts, and remove application-side splitting of those parts.

## 0.28.0 - 2026-10-31

### Added

- Contract clients expose `clientActivity(client)`, a native Effect `Stream` with a `current` Effect reporting finite RPC calls, queued live invalidations, refreshing query atoms and received live hints.
- Screen drivers accept that activity as `pending`, wait for idle activity with their renderer before screen assertions, and expose `nextLiveHint()` for the next client delivery. Stories keep live coalescing enabled.

## 0.27.0 - 2026-10-31

### Added

- Browser readouts expose each subscription opening's state and an Effect that waits for all openings to receive a first response or a tagged refusal, without polling.
- Contract clients accept a session identity protocol factory so custom transports can follow sign-in and sign-out.

### Fixed

- Story kits with unmet creation service requirements report the missing service in TypeScript errors instead of an unrelated composition property error.

### Breaking

- `browserReads().protocol` is now a session identity protocol factory. Continue passing it directly to `makeClient`; native Layer consumers must call `observed.protocol(undefined)` for an anonymous client, or pass the session identity. The same readout counts traffic across session sockets.

## 0.26.3 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.26.2 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.26.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.26.0 - 2026-10-30

### Added

- Browser story kits can use `browserReads` to count and inspect queries and subscription openings on a page's shared live WebSocket, inspect received change hints, and await hints with scoped `watchHints` subscriptions without polling.
- Hold a forwarding proxy's connection with `hold()` and restore traffic with `online()`, including shared WebSocket RPC and live updates. `disconnect()` now returns a promise that resolves on the reconnected client's first WebSocket frame after `online()`.

### Breaking

- Replace calls to the forwarding proxy's `resume()` with `online()`. Use the returned `url` on IPv4 loopback instead of connecting to the proxy over IPv6; proxy startup no longer requires IPv6 support.

## 0.25.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.25.0 - 2026-10-30

### Added

- Export every engine module through the package's existing `.ts` wildcard, including modules under `internal/` in `test` and `vitest-rerun` and `server/internal/` in `test-story` and `test-sql`, so downstream kits can reuse them directly. Importing the rerun worker leaves test execution to its direct launch.

### Changed

- Generated applications import React test helpers from their existing `@shivaedev/test-story` development dependency.

### Fixed

- Every story in the DOM environment starts with no cookies, `localStorage` or `sessionStorage`, so a story no longer passes or fails because of what an earlier story in the same file stored.

### Breaking

- Remove the legacy engine-first `storyKit` overload. Replace `storyKit<Engine, "ready", Verbs>({ ... })` with `storyKit({ ... })`; annotate the return type of `create` when an explicit engine shape is needed. Stages, verbs and services are inferred from the definition.
- Remove `fakeHttpService.failOnce` and `replyOnce`. Replace either `api.failOnce(route, reply, scope)` or `api.replyOnce(route, reply, scope)` with `api.scriptFault(route, { kind: "status", reply }, scope)`. The default still consumes only the next authorized matching request. The result now contains a `lift` effect, and narration uses the existing scripted-fault wording.
- Move the React test helpers to `@shivaedev/test-story/client/react.ts`. Replace imports from `@shivaedev/react/client/testing.ts` with this path for `render`, `eventually`, `captureReactWarnings`, `expectNoReactWarnings` and their types. Add `@shivaedev/test-story` as a development dependency and install its React helpers' optional peers `react`, `react-dom` and `@effect/atom-react` when using them. React no longer brings `@shivaedev/test` into applications as a runtime dependency.
- Kits declaring `outbound` and direct `routeOutbound(routes)` scopes now refuse unrouted external Node fetch requests and fail at scope close, even when application code catches the fetch error. Add hostnames to the outbound map, or explicitly opt into network access with `outboundPassthrough: true` on the kit or `{ passthrough: true }` as the second argument to `routeOutbound`. Loopback requests remain allowed; the DOM environment still refuses unrouted external hosts.
- Thrown fake HTTP handlers now close the connection and fail the story at scope close with the request and a description of the thrown value. To simulate an upstream error, return an error status or script an HTTP fault instead of throwing.

## 0.24.0 - 2026-10-30

### Added

- Scope screen-driver verbs and readouts with `within(container)`, and mount named member screens with independent cookie sessions, atom registries and scoped roots through `memberScreens`.
- Create password-credential test users with Identity's `passwordUser` helper for real email sign-in stories.

### Changed

- Work Board file edits refresh authorized contract queries over Platform's shared WebSocket, including the Claude plugin's overview. Unrelated document reads retain their values.
- Forwarding proxy fixtures can disconnect and resume real client traffic at the same address.
- Automatic contract live connections expose a `paused` atom; resuming reconciles their mounted queries. Bindings can supply a `resumeWindow` for embedded browser lifecycle events.
- Live status notifications use the registry's asynchronous scheduler, so mounting a query during React rendering does not update another component.
- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

### Breaking

- Work Board removes its `subscribe` RPC. Consumers bind its contract queries with Platform's default WebSocket client instead of consuming Board-specific change hints.
- `WorkspaceConfig.indexing` supplies a progress snapshot Effect. Replace indexing Stream overrides with an Effect that reads current progress.

## 0.23.0 - 2026-10-29

### Added

- Forwarding proxy fixtures relay WebSocket upgrades, including the same origin and trusted proxy headers as HTTP requests. Existing proxy URLs also work for socket clients.

### Breaking

- Screen text readouts concatenate visible HTML text nodes without CSS text transforms or layout line breaks. Update text assertions to match DOM text content; hidden descendants remain omitted.
- Contract clients use Effect RPC over a shared WebSocket by default. Replace `httpClient`, `transformClient` and `serialization` client options with a native `protocol` Layer for custom transports. Node clients can supply upgrade `headers` and a `webSocketConstructor` Layer; browsers use their session cookie automatically.
- Mounting a bound query subscribes before its first authorized read; unmounting releases its subscription. Use `live: false` when binding an ordinary client without subscriptions. Query preparation alone no longer opens a change stream.
- Hosts serve live subscriptions on the WebSocket upgrade at the RPC path. Move HTTP `$changes` consumers to Effect RPC's socket protocol; the POST route serves ordinary RPC only. Configure development proxies to forward WebSocket upgrades.
- React session boundaries bind shared sockets to the identified session, so replacing an account upgrades with its current cookie. They also ask the auth owner to recheck when the live socket closes. Keep `recheck` safe to call after a network interruption; the auth owner still decides whether the session ends.

## 0.22.0 - 2026-10-28

### Added

- Compose independent feature kits with `storyKit({ name, extends: [first, second] })`, inferring their engines, traits, verbs and layer services in one per-test Scope with ordered creation and cleanup. Duplicate verb names, trait stage names and engine fields are rejected at the type level.
- The application host provides Effect's native Crypto service during preflight and deferred construction as well as in application handlers, so commands can generate secure invite codes without ambient randomness.
- Story kits provide native TestCrypto with a fresh seed of 0 for each story, making generated invite codes reproducible. The application’s @effect/platform-node peer supplies its digest implementation.
- Ambient-randomness findings name Effect's Crypto service for secure values and Random for non-secure values.
- `outcomes` checks Effect readouts in row order with one labelled Vitest equality diff, preserving readout error and requirement types and pointing story failures at the spec call.

## 0.21.1 - 2026-10-27

### Fixed

- Cancel timers armed in the DOM environment before removing its globals, so Better Auth's delayed session cleanup cannot access a removed `window`.

## 0.21.0 - 2026-10-27

### Added

- `@shivaedev/test-story` depends on `@shivaedev/test-sql`, so an application's one test dependency brings `@shivaedev/test` and `@shivaedev/test-sql`. It forwards `@effect/sql-pg`, which `@shivaedev/test-sql` needs, as an optional peer.

## 0.20.1 - 2026-10-26

### Fixed

- Skip disabled external stylesheets and module scripts during DOM navigation without logging unsupported-file errors or fetching the assets.

## 0.20.0 - 2026-10-25

### Added

- Screen drivers can act on and read screens without a `pending` option. Only `settle()` requires the signal; without it, settlement fails immediately with the typed `MissingScreenPending` error. Drivers that supply `pending` keep `settle()` typed as `Effect<void>`.

## 0.19.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.19.0 - 2026-10-25

### Added

- Build fake HTTP fault replies from the answered request and the service’s captured Effect clock, through `scriptFault`, `fault`, `failOnce` and `replyOnce`.
- Read completed response statuses, pending requests and unanswered connections from the fake HTTP request log.
- Hold a parameter scope or only its first matching request, and release a scoped hold on another route’s arrival.
- Match trailing `:name*` route parameters across one or more percent-decoded path segments.

## 0.18.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.18.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.18.1 - 2026-10-24

### Changed

- Align published dependency and peer pins and the generated starter with React and React DOM 19.3.1, TanStack Router 1.170.45, Better Auth 1.7.10, happy-dom 21.0.3 and Vitest 5.0.5. The starter also uses pg-boss dashboard 1.12.1.

## 0.18.0 - 2026-10-21

### Breaking

- Test-story's peers are exactly Vitest 5.0.4 and happy-dom 21.0.1. Consumers pin `vitest` to 5.0.4 and, when they run DOM stories, `happy-dom` to 21.0.1; happy-dom remains optional for applications without DOM stories.

## 0.17.0 - 2026-10-19

### Added

- Quality's `manifests/exports-shape` rule checks exports at the package root and in workspace members by default. Modules use one file-preserving TypeScript wildcard with matching source, types and runtime targets; root entries, exact non-code assets, package metadata and null blocks are allowed.

### Breaking

- Quality's Biome preset moves from `@shivaedev/quality/biome` to `@shivaedev/quality/biome/preset.json`. Change the `extends` entry in your Biome config to the new path; the old alias is removed. TypeScript preset paths are unchanged.
- `@shivaedev/effect-pg-boss`, `@shivaedev/effect-test-sql`, `@shivaedev/local-postgres` and `@shivaedev/test-story` expose server modules at their file paths. Add `/server/` after the package name in imports, for example `@shivaedev/test-story/server/storyKit.ts`. The shortened paths are removed; internal server modules remain blocked.
- Work Board moves `@shivaedev/work-board/client/client.ts` to `@shivaedev/work-board/browserClient.ts`; change browser-client imports to that file path. `@shivaedev/work-board/client/document/View.ts` is removed: consume document queries with your own renderer, or use the bundled Board browser UI. The client bundle stays private and the old export overrides are removed.

## 0.16.0 - 2026-10-19

### Added

- `screenDriver.find(target, { timeout }?)` waits for a unique element by selector or role and accessible name, narrates the lookup, and returns the element with the actions' candidate diagnostics when no unique target appears.

## 0.15.0 - 2026-10-19

### Added

- Scope `fakeHttpService` stalls, immediate faults and one-shot replies by decoded path parameters with `FakeHttpScope`.
- Script future status, drop and reset faults with `scriptFault` and `FakeHttpScriptOptions`, optionally repeat until the returned `FakeHttpScript.lift` control or strike after the route's reply applies its effects.
- Declare per-route guards alongside the service guard; rejected requests receive 401 before holds, arrival scripts or faults are consumed.

## 0.14.0 - 2026-10-19

### Added

- `screenDriver` actions and text/value readouts accept `ScreenTarget` selectors or `{ role, name }` targets, with exact string or regular-expression accessible names, hidden-element exclusion, candidate diagnostics and role/name narration.
- `screenDriver.accessible(element)` computes an existing element's accessible name and role without narration; `accessible(selector)` keeps its narrated readout.

## 0.13.0 - 2026-10-19

### Added

- `ForwardingProxyOptions.localAddress` selects the proxy's source socket address and rejects unavailable addresses during acquisition. `ForwardingProxyOptions.forwardedHops` appends visitor and edge hops after the client's `x-forwarded-for` chain instead of the caller address; fixed `headers` still override the generated chain.

## 0.12.0 - 2026-10-18

### Added

- Fake HTTP services expose `stall`, `replyOnce`, `releaseOnArrival` and `fault` controls for body stalls, raw byte and iterable chunk replies, automatic hold release on route arrival, and faults injected into arrived requests or replies in flight. `FakeHttpReply.chunks` accepts string or byte iterables, and the exported `FakeHttpFault` describes status, pre-header drop and mid-body reset faults. Controls validate route names, narrate through the story and clean up with its scope.

## 0.11.1 - 2026-10-18

### Changed

- Release with updated workspace dependencies.

## 0.11.0 - 2026-10-18

### Added

- Pass a UTC `DateTime` to the existing `clock` option to pin a story or Effect fixture before its per-test setup runs. The exported `EffectClock` type now accepts `DateTime.Utc` alongside `"test"` and `"live"`. Hosts, workers and screens acquired with the story's Effect Context share native `Clock` / `TestClock`, including explicit `TestClock.adjust` advances; application code using `Clock` or `DateTime.now` needs no changes.

## 0.10.0 - 2026-10-18

### Added

- Platform exports `authTestUtils(options?)` and `signedInUser(auth, fields)` from `server/better-auth/testing.ts` for typed Better Auth test utilities and signed-in story preconditions with user fields and roles, without OAuth or password hashing.
- Test-story exports `seedCookies(cookies)` and `DomCookie` from `seedCookies.ts` to seed happy-dom's cookie container, including HttpOnly session cookies accepted by a real HTTP host.

## 0.9.0 - 2026-10-18

### Added

- `forwardingProxy(upstream, options?)` and `ForwardingProxyOptions` from `@shivaedev/test-story/forwardingProxy.ts` provide a scoped loopback proxy for host stories. It forwards requests and responses, appends the caller to `x-forwarded-for`, and applies the story's configured headers.

## 0.8.0 - 2026-10-18

### Added

- `screenDriver(options).accessible(selector)` returns and narrates an element's computed accessible name and role, including label references that take precedence over `aria-label`.
- Export `screenDriver(options)`, `ScreenDriverOptions` and `ScreenDriver` from `screenDriver.ts`: narrated DOM clicks, text entry, form submission and screen readouts, with settlement driven by the app's pending signal and an optional renderer `act` adapter. Screens use the existing DOM transport to reach fake HTTP services, including identity providers.
- Screen drivers accept a root getter for document navigation and a per-call `settle({ timeoutMs })` limit.
- Export `routeOutbound(routes)` from `routeOutbound.ts` to scope outbound routing alongside a story's fake HTTP service.
- Screen actions and readouts reject hidden targets and targets inside hidden ancestors; form submission also refuses inert ancestors.
- Accept `stages: []` in `storyKit` definitions for engines initialized entirely in `create`, preserving inferred engine and verb types with no available trait stages.

## 0.7.1 - 2026-10-18

### Fixed

- Publish against `@shivaedev/effect-test` 0.6.0 so framework consumers share the current test runner.

## 0.7.0 - 2026-10-18

### Added

- `fakeHttpService` serves a scoped loopback API for story kits, with named path-param routes, an auth guard, JSON pages, one-shot replies, request holds and an ordered request log. Bind `narrate(story.tell)` to tell requests and controls in the story.

### Changed

- Point application story authors to the shared `story-testing` skill and align README guidance with observable results, explicit assertions and database isolation.

## 0.6.0 - 2026-10-18

### Added

- Let the OTLP receiver's status callback return `undefined` to withhold response headers, or set `answer: null` to send headers without completing the body.

## 0.5.0 - 2026-10-17

### Added

- Export `otlpReceiver` from `otlpReceiver.ts`: a scoped local OTLP/HTTP JSON and protobuf receiver with decoded span readouts and raw export headers and body bytes. Export `OtlpSpan`, `OtlpExport` and `OtlpReceiverOptions` for story kit authors.
- Gate every story in a kit with the inferred definition's `runIf` boolean option. A false condition skips every `it` variant before setup, including `fails` and `only`, while preserving per-story skips and conditions.

### Fixed

- Run every stage's `after` hook without the story's parent span, including its scoped teardown and finalizers, so hosts booted after deployment can start independent request traces while story verbs keep their story span.

## 0.4.1 - 2026-10-17

### Fixed

- Run engine creation without the story's parent span, so in-process HTTP handlers capture an independent context: requests without trace headers start root traces, and `traceparent` continues the supplied trace. Traits, steps and the story body retain their story span.

## 0.4.0 - 2026-10-17

### Added

- `domNavigate(url?: string | URL): Promise<Response>` follows document redirects, keeps cookies and loads the final HTML for DOM stories, including social sign-in through an outbound OAuth fake.

### Fixed

- Keep Node fetch for in-process hosts and route the DOM document's asynchronous HTTP requests through the same outbound fakes. Unrouted external hosts fail DOM stories with the hostname, even when application code catches the request error.
- Pass the `domFetch` result explicitly to browser clients (for Better Auth, `fetchOptions.customFetchImpl`); global fetch now belongs to the host. Happy-dom remains an optional peer for the DOM environment.

## 0.3.0 - 2026-10-17

### Added

- `@shivaedev/test-story/domEnvironment.config.ts` exports a Vitest environment with Node's global `Request`, `Response`, `Headers` and abort classes for an in-process HTTP host, while happy-dom fetch keeps the client's cookie jar. Fetch accepts native headers and request inputs. Better Auth sign-up, sign-in, session reads and sign-out are tested against the starter's real PostgreSQL host, including its auth client and client response inspection.
- `domFetch(baseUrl)` from `@shivaedev/test-story/domFetch.ts` sets the happy-dom page origin to its host and resolves relative fetch requests.
- `storyKit` accepts `outbound: Readonly<Record<string, string>>` to route selected hostnames from Node's built-in `fetch` to fake server origins for each story, then restore the previous dispatcher after success or failure. Other hosts pass through unchanged.

## 0.2.1 - 2026-10-16

### Fixed

- Let `create`, stage `after` hooks and traits return an Effect directly, with inferred engine types, checked service requirements and the story's Scope, alongside generators and synchronous functions.

## 0.2.0 - 2026-10-13

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/vitest` 4.0.4 and Vitest 5 alongside it.

## 0.1.1 - 2026-10-12

### Added

- Story creation, staged hooks, run hooks, traits and bodies can use the runner’s per-test `Scope` without a worker Layer supplying it. Unrelated services still require a matching Layer.
- `StoryKitDefinition.around` wraps creation, staged seeding and the body while leaving worker acquisition outside the wrapper.
- `StoryKitDefinition.clock` selects the kit’s default clock; per-story clock options take precedence.

### Changed

- Verify `skip`, `skipIf` and `runIf` in an isolated runner, with passing suite assertions for registration and setup/body non-execution instead of skipped suite tests.
- Clarify roadmap ownership, failure-narration lifetime and output limits; keep the existing README and `docs/` publication shape.
- Build package JavaScript, declarations and source maps with TypeScript 7.

## 0.1.0 - 2026-10-06

### Added

- `@shivaedev/test-story/storyKit.ts` exports `storyKit(definition)`, one story kit per engine. The definition names the engine, says how to `create` a fresh one, the optional `layer` that provides its services, the `stages` traits are applied in with an optional `after` hook per stage, the optional `run` hooks (`step`, `maxSteps`, `failed`, `diagnose`), an optional `inspect` and the `verbs` a test acts through. Every hook may be a plain function or a generator function that yields Effects, and every type is inferred from the definition. A hook, trait or test body that needs a service the layer does not provide does not compile.
- The kit returns `trait`, `traits` and its own `it(name, traits, body, options)`, built on `@shivaedev/effect-test`. Each test starts a fresh engine, seeds the traits stage by stage and runs the body with the verbs and the `story`: its `engine`, `lines`, `tell(line)` and `runUntil(condition, { maxSteps })`. `it.fails`, `it.only`, `it.skip`, `it.runIf` and `it.skipIf` work as in Vitest.
- Every test of a kit is named after its genre, such as `Bakery Story: steps until the condition holds`, so `-t "Bakery Story: "` picks one engine's stories. `@shivaedev/test-story/genreTags.ts` exports `genreTags(...kitNames)`, which declares a Vitest tag per kit, such as `bakery-story`, for `--tags-filter`. A kit tags its tests only with a genre the config declares, and runs them untagged and silently otherwise.
- A trait that throws, fails or dies refuses the setup with `the trait "<line>" refused to set up the <engine>: <cause>`, a `help:` line and the thrown value as the error's `cause`. An interrupted trait stays interrupted.
- `story.runUntil` steps the engine until the condition holds, dies with what `run.failed` reports even when the condition also holds, and after `maxSteps` steps dies with `run.diagnose`. The typed failures of the run hooks and the condition stay in its error channel.
- A failed story prints under its test's first error: a short guide to reading it, every line in order, a mark where it stopped or on the trait that refused with the spec line there, the engine's state from `inspect` as JSON (written to `node_modules/.cache/test-story/` when longer than 2,000 characters), and the command that reruns the test. The package breaks what it prints at 120 columns, except the story's own lines. A thrown string, plain object or tagged error prints by its content.
