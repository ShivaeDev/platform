# @shivaedev/test-story

Tests that read like short English stories and run the real engine. A spec names its setup in domain words, acts through the application's verbs and lets the engine run, so a human sees at a glance what is tested and an agent writes fewer lines to test more of the stack.

## Why you want this

When agents write most of the code, test files grow into hundreds of lines nobody reads. Each test rebuilds its setup by hand, mocks whatever was too much work to build, and hides what it actually checks. A story test holds only what is specific to it:

```ts
bakery.it("steps the bakery one minute at a time until the dough runs out", [ovenIsLit(), hasDough(3)], function* ({ oven }) {
	expect(oven.minutes()).toBe(0);

	yield* oven.bakesEverything();

	expect(oven.minutes()).toBe(3);
});
```

That is a whole test. `bakery.it` comes from the bakery's story kit. The list holds its traits, `ovenIsLit()` and `hasDough(3)`, which are written once and shared by every spec. `oven.bakesEverything()` performs the baking action until the dough is gone, and `oven.minutes()` reads how long the oven has baked, before and after it. The spec states each expectation. Every story runs the whole engine, so each test also checks the parts its author never thought to mock, and because a spec reads as English, a sloppy test stands out in review.

When a story fails, it prints itself. One of this package's own failing stories expects 2 loaves from one ball of dough, and the test fails with this message:

```text
loaves: expected 1 to be 2 // Object.is equality

╭─ test-story: how to read the story below
│ "given" lines are the test's traits, the other lines were told by verbs and engine steps as they ran, and ✗ marks
│ where the test stopped. The traits, verbs and steps live in the bakery story kit that this test imports.
╰─

  given  the oven is lit
  given  the baker has 1 balls of dough
         1m a loaf comes out of the oven
✗        the test failed after the line above
         at src/test-support/failingStories.ts:12:34

The bakery when the test failed:
{"bowls":1,"capacity":3,"dough":0,"flour":0,"loaves":1,"minute":1,"orders":[],"ovenLit":true,"overfired":false,
"smoking":false,"starter":false}

Rerun: vitest run 'src/test-support/failingStories.ts' -t 'Bakery Story: marks where an assertion stopped the story'
```

The first line is the assertion's own message. The box under it tells a reader who has never seen the package how to read what follows. Then comes the story: the two traits the test named, the line the bakery told as it baked, and a `✗` where the test stopped, with the spec line it stopped at. Last come the bakery's whole state at that moment and the command that reruns the test, so the failure alone is enough to find the cause.

## Using it

Every source module is available through its `.ts` subpath. Kit authors choose which engine pieces to depend on. The core kit imports Effect submodules directly and leaves DOM, browser, PostgreSQL and OTLP engines out of its module graph. React mounting, member windows, cookie seeding, browser reads and OTLP decoding load their optional implementations when used, so a shared application kit can import an integration without loading its engine.

Before writing or reviewing stories, follow the [story-testing skill](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/SKILL.md), shipped by `@shivaedev/skills`. It owns the rules for how a story reads, observable evidence, boundary-driven setup, verbs and readouts, assertions, jobs, framework gaps, faked preconditions, database isolation and focused runs. The examples below explain this package's API; framework fixtures exercise this package's responsibilities, rather than prescribe application scenarios.

### How to think about it

An application has an **engine**: the real thing a test drives, such as a bakery simulation, a game store or a service with its database. A **story** is one test's run of a fresh engine. It starts from **traits**, sentences of setup in domain words that each change the engine, and goes on through **verbs**, the entry points a user or caller reaches, such as `baker.kneads(2)` or `oven.bakesEverything()`. The engine may also run on its own, one **step** at a time, until something the test waits for holds. Every trait tells a line, and verbs and steps tell what they do, so the story is both the plan the test gave and the trace of what happened, in order.

Every story belongs to a **genre**, the kind of engine it runs. The kit names each of its tests after its genre, such as `Bakery Story: steps until the condition holds`, so a report shows which engine a test runs and one run can pick the bakery's stories and leave the others.

The package runs on Effect and Vitest, but an engine needs neither: every hook, trait and test body may be a plain function. Use a generator function to yield Effects when a hook needs a service or fails with a typed error; the kit runs it, so no definition needs `Effect.gen`. Creation, stage `after` hooks, `inspect` and traits may also be plain functions that return an Effect directly. The kit runs that Effect in the story's Scope, with the services from its layer.

The work splits into three layers, and each is written by a different hand at a different time:

1. **Once per engine**, a story kit in `test-support/` says how to create the engine, which services it needs, and how to seed, step and show it.
2. **Once per feature**, traits and verbs in the kit name that feature in domain words.
3. **In every test**, a spec tells a story with the kit's `it` and checks what a user would see.

### The verb shape every kit follows

A verb performs one action on the real engine or reads one observation. An action may return its real response, such as an HTTP response; it does not orchestrate a scenario and package the measurements for the spec. A readout reports what happened without deciding whether it was correct. The spec shows each action in order and states every expectation.

Acquire real services in `create` or a trait inside the story's per-test Scope, with dependencies provided by `layer`. Keep those services on the engine so verbs use the same running instance; scoped cleanup releases them after the story. Do not build and tear down services inside each verb. When closing a service is the action under test, expose that action separately from acquisition and observation.

| Shape to avoid                                                                                               | What to do instead                                                                                           |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| A verb runs a whole scenario and returns the measurements the spec asserts.                                  | Give each action and observation its own verb; let the spec compose them and compare the observations.       |
| A verb hard-codes the expected outcome or hides assertions.                                                  | Return the real response or observation, and put expected values and all assertions in the spec.             |
| A verb does two jobs and returns both results.                                                               | Split the jobs into two verbs and show both calls in the spec.                                               |
| A verb silently does nothing when its target is missing, such as `button?.click()`.                          | Fail with a message naming the missing target, then perform the action only once the target exists.          |
| An engine default hides what the story declares, such as a lit oven, signed-in user or authorization header. | Start with a neutral engine and name the precondition in a trait or pass the input explicitly in the action. |

The bakery below starts with a cold oven and no dough. Its traits declare heat and dough, its baking action returns no report, and its readouts expose loaves and elapsed minutes separately. `runUntil` waits for that one engine action to complete; it does not replace a spec's sequence of actions.

Every story gets the `effect/crypto` services of `NodeCrypto.layer`, with `SecureRandom` seeded with `0`, created afresh before its wrapper, engine creation, traits and body. `StoryCrypto` from `server/storyIt.ts` names those services. A command that yields `SecureRandom` can therefore produce the same invite code in every story, without a kit-specific random source. UUIDv7 and ULID also read the story's clock; pin it when asserting the complete value. These deterministic values belong only in tests.

### 1. Once per engine: the story kit

`storyKit(definition)` from `@shivaedev/test-story/server/storyKit.ts` turns one definition into the kit. Every type, the engine's, the stages', the verbs' and the services', is inferred from it.

```ts
export const bakery = storyKit({
	after: {
		*kitchen(state) {
			if (state.bowls === 0) {
				return yield* new NoBowls();
			}
			state.capacity = state.bowls * DOUGH_PER_BOWL;
		},
	},
	create: emptyBakery,
	layer: Supplier.layer,
	name: "bakery",
	run: {
		diagnose: stillWaiting,
		failed: ovenTrouble,
		maxSteps: 60,
		*step(state, tell) {
			state.minute += 1;
			if (state.overfired) {
				return yield* new BurntLoaf({ minute: state.minute });
			}
			state.dough += state.starter ? 0 : -1;
			state.loaves += 1;
			tell(`${state.minute}m a loaf comes out of the oven`);
		},
	},
	stages: ["kitchen", "pantry"],
	verbs: (state, story) => ({
		baker: {
			kneads: (count: number) => {
				story.tell(`the baker kneads ${count} balls of dough`);
				state.dough += count;
			},
		},
		oven: {
			bakesEverything: (maxSteps?: number): Effect.Effect<void, BurntLoaf> => story.runUntil((current) => current.dough === 0, { maxSteps }),
			loaves: () => state.loaves,
			minutes: () => state.minute,
		},
	}),
});
```

This is a trimmed copy of the bakery kit this package tests itself with; the real kit also declares `inspect: (state) => state`, which prints the engine as JSON in the failure report below. `emptyBakery`, `stillWaiting` and `ovenTrouble` are plain functions beside it. `kitchen` and `step` are generators because they fail with typed errors, `NoBowls` and `BurntLoaf`.

| Hook                   | Says                                                                                                                                                                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                 | What the engine is called in failures, "the bakery", and the kit's genre, "Bakery Story".                                                                                                                                                                                                                                 |
| `outbound`             | Optional. A map of exact hostnames to fake server origins for Node fetch and the DOM environment's document requests.                                                                                                                                                                                                     |
| `outboundPassthrough`  | Optional. Set to `true` to let unrouted Node fetch requests reach the network. The DOM environment still refuses external hosts without a route.                                                                                                                                                                          |
| `around(effect)`       | Optional. Wraps creation, staged seeding and the body; worker Layer acquisition remains outside it. It may require the worker services and per-test Scope.                                                                                                                                                                |
| `clock`                | Optional. `"test"` by default, or a UTC `DateTime` to start TestClock at that instant. A story’s `options.clock` takes precedence.                                                                                                                                                                                        |
| `create()`             | A fresh engine. Every story starts from a new one.                                                                                                                                                                                                                                                                        |
| `layer`                | Optional. The worker Effect layer that provides the services hooks, traits and test bodies use. Per-test Scope is already available to creation, staged and run hooks, traits and bodies. A hook that needs a service the layer does not provide does not compile, and neither does a test whose traits or body need one. |
| `stages`               | The order traits are applied in. A trait names its stage, and one that names a stage the kit does not declare does not compile.                                                                                                                                                                                           |
| `after`                | Optional. A hook per stage that runs once that stage's traits are applied, even when no trait names the stage, so a value it derives is ready before a later stage reads it. A returned native Effect Context provides services to later stages and the body. Its typed failure fails the test.                           |
| `run`                  | Optional. What `story.runUntil` needs: `step(engine, tell)` advances the engine once and tells what happened, `maxSteps` caps one run, `failed(engine)` returns a sentence when the engine is in a state it cannot recover from, and `diagnose(engine)` says why it has not finished.                                     |
| `inspect`              | Optional. The part of the engine a failure prints. Without it, the failure prints a bounded summary without invoking custom inspectors or getters.                                                                                                                                                                        |
| `verbs(engine, story)` | One action or one observation per verb. A verb that waits for a stepped engine returns the Effect from `story.runUntil`; the spec reads observations and asserts separately.                                                                                                                                              |

Every test of the kit is named `Bakery Story: <its name>`, so `vitest run -t "Bakery Story: "` runs only the bakery's stories with no setup. A project that splits runs by Vitest tags can also tag them:

```ts
import { genreTags } from "@shivaedev/test-story/server/genreTags.ts";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: { tags: genreTags("bakery", "mill") },
});
```

`genreTags(...kitNames)` declares one tag per kit, named after it: `bakery-story` and `mill-story` here, and `game-store-story` for a kit named "game store". A kit tags its tests only with a genre the config declares, because Vitest refuses a test whose tag the config leaves out, so a config without the line runs every story untagged and prints nothing about it. With the tags declared, `vitest run --tags-filter=mill-story` runs the mill's stories and skips the bakery's, and `--tags-filter` takes any of Vitest's tag expressions, such as `'!mill-story'`. A root config whose inline projects extend the package's config gets these tags from it, so `--tags-filter` works from the root too.

#### Composing feature kits

Compose kits when one story crosses features that already have their own engines, traits and verbs. Keep each feature kit independent; an integration kit imports the kits and their public trait factories, so neither feature needs to import the other's internals.

```ts
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { bakery } from "./bakery.ts";
import { mill } from "./mill.ts";

export const village = storyKit({ extends: [mill, bakery], name: "village" });
```

```ts
import { expect } from "vitest";
import { hasDough, ovenIsLit } from "#test/bakery.ts";
import { village } from "#test/village.ts";
import { sailsAreTurning } from "#test/mill.ts";

village.it("runs the mill's traits when the village joins the mill and the bakery", [sailsAreTurning()], ({ sails }) => {
	expect(sails()).toBe("turning");
});

village.it("keeps the bakery's stepped verbs when the village joins the mill and the bakery", [ovenIsLit(), hasDough(2)], function* ({ oven }) {
	yield* oven.bakesEverything();

	expect(oven.loaves()).toBe(2);
});
```

Save the kit as `test-support/village.ts`; the specs import it with the mill's and the bakery's traits. `extends` takes one or more kits. The composed engine includes each kit's engine fields, the body receives all their verbs, and traits from either kit work directly. Types for engines, stages, verbs and layer services remain inferred. A composed kit can itself appear in `extends`.

Creation runs in dependency order, left to right, before any traits. Stages and their `after` hooks then run in that same order, regardless of the order traits appear in the spec. All creation, traits, hooks and the body share one per-test Scope, whose finalizers release resources in reverse acquisition order, including after a failed story. Feature verbs retain their own `runUntil` hooks, so the bakery's waiting verb still steps the bakery. Use each feature's waiting verbs when driving a composed story.

Top-level engine fields, verb names and trait stage names must be unique across the kits. A collision fails typechecking with a message such as `Cannot compose story kits: duplicate verb names` and the conflicting name. Give stages feature-specific names when composing; a trait's stage selects its feature's setup hooks. Traits are each feature kit's own `kit.trait` values and `kit.traits` combinations.

#### Routing outbound HTTP

When application code calls a hard-coded third-party URL, set `outbound` on its kit to send those requests to a fake server:

```ts
const app = storyKit({
	...appDefinition,
	outbound: { "github.com": fakeUrl, "api.github.com": fakeUrl },
});
```

`appDefinition` holds the application's kit hooks, and `fakeUrl` is the listening fake server's HTTP or HTTPS origin, such as `http://127.0.0.1:4321`. The map matches exact URL hostnames, across ports. It replaces the destination origin while keeping the request's path, query, method, headers and body. For example, a POST to `https://github.com/login/oauth/access_token` reaches the fake's `/login/oauth/access_token`. When a kit declares `outbound`, only loopback hosts (`localhost`, IPv4 loopback addresses and `[::1]`) may pass through without a route; every other hostname must have an `outbound` fake. Node kits can opt into network access for unrouted hosts with `outboundPassthrough: true`. Composed kits inherit that opt-in from their constituent kits. The DOM environment always refuses unrouted external hosts. A refused request fails the story and names its hostname, even when application code catches the fetch error.

`routeOutbound(routes)` from `@shivaedev/test-story/server/routeOutbound.ts` installs the same routing in the current Effect Scope. Acquire a `fakeHttpService` in `create`, then yield `routeOutbound({ "api.example.com": api.url })` so the fake listener and its routing belong to that story. Pass `{ passthrough: true }` as its second argument to allow unrouted Node fetch requests.

Separate registrations compose: every active registration's hosts remain reachable. If registrations name the same host, the newest active registration wins. Closing a scope removes only its registrations, revealing any earlier route for that host. Unrouted external hosts remain refused while any active registration requires strict routing.

Routing uses the global dispatcher that Node's built-in `fetch` already uses. The kit's `outbound` option installs routing before `around`, creation, traits and the body, stays active during scoped cleanup, and removes its registrations after each story, including a failing story. The original dispatcher is restored when the last registration closes. Stories within one worker must run one at a time because that dispatcher is shared; parallelism belongs between workers or inside one story. The DOM environment uses the same routing for host-side Node fetch and document requests, including redirect destinations. It refuses external hosts even when the kit omits `outbound`. A kit composed with `extends` always has an `outbound` map, so it routes in Node as well, even when none of its kits declares one.

#### Asserting on application traces

Start an in-process host in `create` or a stage's `after` hook, such as `after: { deployment }`. Creation and every `after` hook run without the ambient parent span, so an Effect HTTP handler that captures its context does not inherit a span placed around the story. Their scoped teardown and finalizers retain that detached context. The tracer, services and per-story Scope remain available. Traits, verbs, engine steps and assertions in the story body keep the span supplied by `around`.

This lets an application's story assert that a request starts its own trace: a request without trace headers starts a root trace, and a request with `traceparent` continues that trace. Host startup and cleanup do not join the story's trace.

A kit can collect spans with `spanRecorder` from `@shivaedev/test-story/server/spanRecorder.ts`, or start a fake OTLP receiver and point the application's exporter at it. Expose collection, exporter flush and any bounded wait as separate verbs. Assert only after the request span has ended. `yield* spanRecorder` in the kit's scoped `create` acquires a native in-memory tracer for that story, and recording stops when the acquiring Scope closes, so a fiber that outlives its story adds nothing to the story's readouts. It gives `tracer`, `layer` (the tracer as a Layer), the recorded `spans`, the readouts `names()`, `paths()` (each span as `parent > child`), `spansNamed(name)` and `attributeValues()` (every recorded attribute value as a string), and `whenSpanEnds(matches)`, which waits until the first recorded span that matches has ended. This small kit uses Effect's Web Request handler as its host:

```ts
import { Effect } from "effect";
import { HttpEffect, HttpServerResponse } from "effect/http";
import { expect } from "vitest";
import { describeSpan, spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const app = storyKit({
	around: (effect) => effect.pipe(Effect.withSpan("story")),
	*create() {
		const recorder = yield* spanRecorder;
		const context = yield* Effect.context<never>().pipe(Effect.withTracer(recorder.tracer));
		const handler = HttpEffect.toWebHandlerWith(context)(Effect.succeed(HttpServerResponse.text("ok")));
		return { handler, recorder };
	},
	name: "traced application",
	stages: ["ready"],
	verbs: ({ handler, recorder }, story) => ({
		sendsRequest: (headers: HeadersInit = {}) =>
			Effect.promise(async () => {
				story.tell("a caller sends a request");
				await (await handler(new Request("http://app.test/", { headers }))).text();
			}),
		serverSpans: () => Effect.sync(() => recorder.spans.filter((span) => span.kind === "server").map(describeSpan)),
	}),
});

app.it("starts each request in a root span of its own", [], function* ({ sendsRequest, serverSpans }) {
	yield* sendsRequest();

	expect(yield* serverSpans()).toStrictEqual(["a root span, ended"]);
});

app.it("continues the trace context a request's headers carry", [], function* ({ sendsRequest, serverSpans }) {
	yield* sendsRequest({ traceparent: "00-1234567890abcdef1234567890abcdef-1234567890abcdef-01" });

	expect(yield* serverSpans()).toStrictEqual(["under external span 1234567890abcdef in trace 1234567890abcdef1234567890abcdef, ended"]);
});
```

A kit collects log lines the same way, with `logRecorder` from `@shivaedev/test-story/server/logRecorder.ts`. `yield* logRecorder` in the kit's scoped `create` acquires an in-memory Effect logger for that story, and recording stops when the acquiring Scope closes. It gives `logger`, `layer` (the logger as a Layer that replaces the default loggers), the recorded `logs`, the readout `messages()` and the wait `untilLogged(matches, { name, timeout })`. Each recorded line holds its `level`; its `message`, which is a single argument unwrapped to itself or several arguments as an array; its `cause`; its `annotations`; its `logSpans`, the labels and start times of the Effect log spans it was written in; and its `traceId` and `spanId`, the ids of the span it was written in, or `undefined` outside a span. `untilLogged` ends with the first recorded line that matches, including one recorded before the wait began, fails with `SignalNotReceived` when its live-time deadline passes or the recorder's scope closes first, and is how a kit acts the moment a line is logged instead of adding a logger of its own. The layer leaves Effect's minimum log level alone, so a kit that reads debug lines also provides `References.MinimumLogLevel`. Readouts derive what a story asserts from `logs`, such as the warnings alone or each failure's tag.

`describeSpan` turns each span into words, so the specs compare sentences instead of reading span fields and tags. Detachment only removes the incoming parent: spans that application startup explicitly creates still follow native Effect semantics.

#### Visiting an app over HTTP

Use `httpVisitor` from `@shivaedev/test-story/server/httpVisitor.ts` in the kit's scoped `create` or `after` hook after starting the real app. Each call acquires a separate cookie jar and a separate edge proxy, which closes with the calling Scope:

```ts
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";

const ada = yield* httpVisitor(upstream, {
  baseUrl: "https://app.example",
  headers: {
    origin: "https://foreign.example",
    "x-forwarded-for": "198.51.100.7",
    "x-real-ip": "192.0.2.4",
  },
  edge: { forwardedHops: ["203.0.113.9"] },
});

const bob = yield* httpVisitor(upstream, { baseUrl: "https://app.example" });
```

`upstream` is the app's local HTTP listener. `baseUrl` is the public URL the visitor sees; it defaults to `upstream`. HTTPS here models TLS termination at the edge: transport to the local app remains HTTP. Requests present that public URL as a browser at it would: its host as `Host`, the same host and scheme through `X-Forwarded-Host` and `X-Forwarded-Proto`, and its origin as `Origin` on every request but a GET or HEAD and on the RPC socket's handshake. So the visitor passes the app's own origin check by construction: identity's same-origin check on a local host, and its public-origin check behind a trusted proxy. A kit sets no `Origin` of its own except to present a foreign one. Secure cookies are accepted and sent only for HTTPS public URLs, including when the hostname is localhost. Ordinary and HttpOnly cookies are kept automatically, scoped by host/domain and path, and updated or removed by the app's Set-Cookie headers. Cookie expiry uses the story's Effect Clock. The visitors never share cookies.

`headers` supplies visitor request defaults; a request's own headers override them without case sensitivity. In this example the app receives Origin `https://foreign.example`, X-Forwarded-For `198.51.100.7, 203.0.113.9`, and X-Real-IP `192.0.2.4`. `edge` accepts `ForwardingProxyOptions`: its headers override the visitor's headers, and `forwardedHops` chooses which addresses the edge appends. Give each visitor its own edge policy to test trusted proxy boundaries.

`yield* ada.request("/session")` returns a native Response in an Effect. It accepts a path or an absolute public URL and optional fetch request options for method, headers, body and signal. Every request goes through this visitor's edge to the same upstream app; an absolute URL changes the public host/scheme used for headers and cookie selection. Redirects are returned without following them, and their cookies are retained, so the next story action can explicitly visit the Location. There is no credentials or redirect option. This HTTP client does not enforce browser CORS or SameSite policy.

`yield* ada.cookies()` returns the cookies the visitor holds at the story clock's current time, sorted by domain, path and name. Each entry, a `VisitorCookie` from `server/visitorCookies.ts`, has the cookie's `name`, decoded `value`, `domain`, `path`, `httpOnly`, `secure` and `sameSite` (`"lax"`, `"strict"`, `"none"` or `undefined`). Expired and deleted cookies are gone from it. A kit translates it into a readout in domain words, such as whether the session cookie is HttpOnly.

`yield* ada.seedCookies(cookies)` puts cookies into the visitor's jar as if the app had set them, for a precondition such as a minted session. It takes the same `{ name, value, domain?, path?, httpOnly?, secure?, sameSite?, expires? }` entries as `seedCookies` for a DOM window, which are the `cookies` that `mintUser`, `signedInUser` and `signInAgain` from test-kits return.

`ada.protocol` is the page's RPC protocol, a native `Layer<RpcClient.Protocol>` over WebSocket, the transport an application's own contract client uses for queries, commands and live changes. Each build opens one socket with ndjson serialization to the public URL's `/rpc` through the visitor's edge, and the handshake carries the cookies the visitor holds at that moment, its public host and scheme, and its Origin. The socket closes with the Scope that built it. Its pings and their timeout run on live time, as a browser page's client does, so a story that advances its clock with a page open keeps the socket while the story clock still drives the app. Give it to a page's client as `makeClient`'s or `clientApp`'s `protocol` option, or to `browserReads` to count that page's reads, so a screen kit hands its client the visitor's session instead of building a cookie header:

```ts
const client = makeClient({ notes: Notes }, { protocol: ada.protocol });
```

`yield* ada.rpc(Group)` returns an Effect RPC client for that `RpcGroup` over one socket from `ada.protocol`, closed with the calling Scope. A kit wraps each call in a verb, as `as(name).asksWhoCalls()` does in this package's own visitor kit.

`yield* ada.follow(upstream)` points the visitor's edge at a host that restarted on a new local address. The visitor keeps its cookie jar, so a story that restarts the app keeps its signed-in visitors: a kit's restart verb calls `follow` on each visitor it holds. A visitor without a `baseUrl` also presents the new address as its public URL.

Keep requests and response decoding inside the application's verbs and readouts. A verb performs one action, and a readout translates the HTTP answer into domain words such as `"signed in as ada"` or `"signed out"`; specs never inspect Exit, Cause or `_tag` shapes. For example, an application's kit exposes `as(name).signsIn()` and `as(name).session()` over its visitor:

```ts
app.it("keeps ada's session separate from bob's", [visiting("ada"), visiting("bob")], function* ({ as }) {
	yield* as("ada").signsIn();

	yield* outcomes([
		["ada's session", () => as("ada").session(), "signed in as ada"],
		["bob's session", () => as("bob").session(), "signed out"],
	]);
});
```

The kit awaits the HTTP answer directly; it needs no sleeps, polling or manual Cookie header copying. For DOM rendering and browser sign-in flows, use the document and member-screen transports below.

#### Controlling a forwarding proxy directly

Use `forwardingProxy` from `@shivaedev/test-story/server/forwardingProxy.ts` in the kit's scoped `create` or `after` hook after starting the host under test:

```ts
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";

const proxy = yield* forwardingProxy(upstream, {
  localAddress: "::1",
  forwardedHops: ["203.0.113.9", "2001:db8::1"],
  headers: {
    host: "internal.test",
    "x-forwarded-host": "app.example",
    "x-forwarded-proto": "https",
  },
});
```

Point story requests at `proxy.url`. The proxy listens on an allocated IPv4 loopback port, forwards the request's method, path, query, body and headers to `upstream`, and returns the host's status, headers and body. It appends the connecting caller's address to `x-forwarded-for`, preserving any existing chain. Set `forwardedHops` to append those addresses in order instead of the caller, so a client chain of `spoofed` with hops `visitor` and `edge` becomes `spoofed, visitor, edge`. The optional `headers` map overrides incoming and generated headers, including `x-forwarded-for` when the story needs a fixed chain.

Set `localAddress` to choose the source socket address of the proxy's connection to the host. The upstream must accept that address family; for a hostname, the proxy resolves the matching family. Use `127.0.0.1` or `::1` for portable loopback stories. An unavailable local address fails acquisition with a message naming it. The proxy returns 502 if it cannot connect to the host. The listener closes with the story's Scope.

#### Dropping and pausing a live client's WebSocket

Stories about reconnects, resumes and live updates need a real WebSocket RPC server whose sockets the story controls. Use `rpcSocketHost` from `@shivaedev/test-story/server/rpcSocketHost.ts` in the kit's scoped `create` hook with the RPC group and a Layer of its handlers, plus any RPC middleware the group declares:

```ts
import { rpcSocketHost } from "@shivaedev/test-story/server/rpcSocketHost.ts";

const host = yield* rpcSocketHost(Counter, Counter.toLayer(handlers));
const client = makeClient({ counter: Counter }, { url: host.url });
```

The host serves the group over WebSocket with NDJSON serialization at `host.url`, an allocated IPv4 loopback port with the `/rpc` path. State the handlers read, such as a stored title, stays in the kit. Its controls are Effects for verbs:

- `drop` destroys every open socket, as a lost connection does.
- `pause` stops reading from every open socket, so the client's frames, pings included, get no answer while the connection looks open. Sockets opened later are read normally.
- `hold` makes every later WebSocket handshake wait. `held` completes for each handshake that reaches the hold, in arrival order, so a verb can wait until the client tries to reconnect. `accept` releases held handshakes and answers later ones again.
- `refuse` answers later handshakes with 503 until `accept` or a later `hold`.
- `handshakes` reads how many handshakes reached the host, and `nextHandshake` completes for each handshake in arrival order, whether it was answered, held or refused.

`hold` followed by `drop` keeps a client reconnecting until the story accepts it, and `refuse` followed by `drop` shows the client an unreachable server. Closing the story's Scope destroys open sockets, which also ends handshakes still held, and closes the server.

#### Reading OTLP exports

Use `otlpReceiver` from `@shivaedev/test-story/server/otlpReceiver.ts` in a kit's scoped `create` hook. It listens on an allocated loopback port and closes with the story scope. Build the application's tracing layer with `receiver.tracerLayer(options?)`, providing native OTLP serialization and an HTTP client:

```ts
const receiver = yield* otlpReceiver();
const tracing = receiver.tracerLayer({ resource: { serviceName: "documents" } }).pipe(
  Layer.provide(OtlpSerialization.layerJson),
  Layer.provide(FetchHttpClient.layer),
);
const context = yield* Layer.build(tracing);
```

Import `Layer` from `effect`, `OtlpSerialization` from `effect/observability` and `FetchHttpClient` from `effect/http`. Provide `context` to the application's work. The layer accepts native tracer options except the destination URL and compression; the receiver supplies its own URL. Use `OtlpSerialization.layerProtobuf` for protobuf exports. The layer includes Effect's tracer logger, so logs become span events even when the surrounding test logger omits it. Logger changes stay inside the provided context, and the story's Scope releases the exporter.

Expose `receiver.flush` as a separate story step. It exports buffered traces and waits on receiver signals for every sampled span that ended before the step, including exports already in flight. It leaves tracing running for later actions. Finish the traced operation before flushing; a span still running has nothing to export. This step tracks exporters built with `receiver.tracerLayer`. An application host builds its own exporter: point its `OTEL_EXPORTER_OTLP_ENDPOINT` at `receiver.url` and expose `receiver.flushHost` as the step, providing the context the host was built into, such as the result of `Layer.build` or `Layer.buildWithScope`: `receiver.flushHost.pipe(Effect.provideContext(context))`. It flushes the host's `OtlpExporter.Flusher` and returns once the exports in flight have reached the receiver, while the host keeps running. A context without an exporter fails the story with advice to set the endpoint.

```ts
app.it("exports a leaked credential and omits a redacted credential", [], function* ({ tracesSecret, flush, exportsSecret }) {
	yield* tracesSecret("redacted credential", true);
	yield* tracesSecret("leaked credential", false);
	yield* flush();

	yield* outcomes([
		["redacted credential exported", () => exportsSecret("redacted credential"), false],
		["leaked credential exported", () => exportsSecret("leaked credential"), true],
	]);
});
```

Here `app` is the application's kit. `tracesSecret` performs one traced action, and the kit exposes the receiver's readouts through its own domain verbs. Readouts return values and the spec states expectations:

| Readout                         | Returns                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `receiver.exportsSecret(value)` | Whether the value occurs in any received export body. It searches raw bytes and decoded JSON keys and values, including escaped strings and fields outside the decoded spans. It also matches URL-encoded and form-encoded values. Transport headers are excluded.                                                                                                                        |
| `receiver.queries()`            | SQL text from `db.query.text` or the older `db.statement` attribute, in received span order. Repeated queries remain repeated.                                                                                                                                                                                                                                                            |
| `receiver.errors()`             | Exception events as `{ operation, message, service, type }`, where operation is the span name, service is the resource `service.name` (undefined when absent), and type is the optional exception type. A failed span without an exception event contributes its status message (or span name), with no type. Status and exception representations of the same failure produce one entry. |

The receiver accepts OTLP/HTTP JSON and protobuf. `spans` flattens all exports into decoded trace and span IDs, parent span IDs, names, numeric OTLP kinds and status codes, attributes, events and links. Attributes retain OTLP key/value objects, including lossless decimal strings for integers; each span also has `resourceAttributes`. `requests` retains every request's unmodified `body` Buffer, parsed `headers`, original `rawHeaders` pairs and `path`. Optional `path`, `status` (a number or attempt callback) and `answer` configure collector responses for failure stories.

For timeout stories, return `undefined` from the `status` callback to accept an export without sending response headers. Set `answer: null` to send headers without completing the response body.

#### Faking an outbound HTTP API

Use `fakeHttpService` from `@shivaedev/test-story/server/fakeHttpService.ts` in a kit's scoped `create` hook. Like the OTLP receiver, it listens on an allocated loopback port and closes with the scope. Routes have names for controls, a method (default `GET`), and a path whose `:segments` become decoded `request.params`. Plain `:name` matches exactly one segment. A final `:name*` matches one or more remaining segments, decodes each segment and joins them with `/` in `params.name`: `/repos/:owner/:repo/contents/:path*` matches nested content such as `contents/a/b/package.json`. Acquiring the service with a rest parameter before the last segment dies with a message naming the route. A reply receives the request and returns a JSON `body` (or a `Uint8Array`/Buffer sent as raw bytes), optional `status` (default 200), and optional response `headers`. A reply with a `body` or `chunks` is sent as `content-type: application/json` unless its `headers` name another type; a reply with neither, such as `{ status: 204 }`, sends no content type unless its `headers` name one.

```ts
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

const api = yield* fakeHttpService({
  guard: ({ headers }) => headers.authorization === "Bearer story-key",
  routes: {
    user: { path: "/users/:id", reply: ({ params }) => ({ body: { id: params.id } }) },
    items: { path: "/items", pages: [["paper", "ink"], ["pens"]] },
  },
});
```

Point the application's real HTTP client at `api.url`, or use the kit's `outbound` map to route its external hostname there. A service-wide `guard` returns a boolean; a missing or wrong credential gets 401 before holds or scripted replies are consumed. Each route can also declare a `guard(request)`; both guards must accept the request before holds, arrival scripts or faults run. A route's guard applies only to that route, so an installation token check can sit beside public routes. Omit the guard for a public fake. Unmatched paths and methods that pass the service guard get 404, and a malformed percent-encoded path gets 400.

If a fake handler throws, the service records the failure and closes the connection. Scope close fails the story with the request and the thrown value, even if the application handles the connection error. Return an error `status` or script a fault to simulate an upstream failure.

In `verbs`, bind `api.narrate(story.tell)` to tell received requests, replies, rejections and hold controls through the story. An optional `tell` callback can also be supplied at acquisition. The service keeps request headers and bytes in `api.requests`. Each entry has a `status`: the numeric status of a completed response, `"pending"` while waiting (including a stalled body), or `"unanswered"` when the connection closes without completing a response. Dropped connections, resets after headers and clients that hang up are unanswered. Statuses include guard rejections, unmatched routes and replies replaced by faults. Readouts can format entries as `GET /repos/o/r/actions/runs/7/artifacts 500`. Narration of normal requests includes only method, path and status.

```ts
api.narrate(story.tell);
yield* api.scriptFault("user", { kind: "status", reply: { status: 502, body: { error: "try again" } } });
const paused = yield* api.hold("user");
const pending = yield* Effect.forkChild(application.loadUser("alice"));
yield* paused.waiting;
yield* paused.release;
const user = yield* Fiber.join(pending);
```

`application.loadUser` is the application's real client call. `scriptFault` affects the next authorized matching request to that named route, then the route answers normally. `hold` pauses delivery until `release`; the route's reply handler runs when the request arrives, so a held reply sees the request and state at arrival. `waiting` completes when the first request reaches the hold. For several arrivals, observe `received` as described under [waiting for a signal](#waiting-for-a-signal). Other routes still answer. HTTP stories use the kit’s controlled clock and wait for request or response signals; the same clock controls the fake’s reply time.

Use the controls through kit verbs after acquiring the service. `scriptFault(route, { kind: "status", reply })` scripts the next authorized reply, including raw bytes or `chunks`, a synchronous or asynchronous iterable of strings and byte arrays. Set `headers["content-type"]` to the story's media type; the default is JSON. Chunks are written in iteration order as they become available, so an async iterable can wait between pieces.

```ts
yield* api.scriptFault("download", {
  kind: "status",
  reply: {
    body: Uint8Array.from([0, 255, 128]),
    headers: { "content-type": "application/octet-stream" },
  },
});
const stalled = yield* api.stall("download");
const pending = yield* Effect.forkChild(application.download());
yield* stalled.waiting;
yield* stalled.release;
const bytes = yield* Fiber.join(pending);
```

`stall(route)` sends the reply's status and headers, then pauses its body. Its `waiting` effect completes at that pause. Its `release` lets the body continue; a client that gives up also stops waiting on the server. Like a hold, a stall remains installed for matching requests until released. Holds pause before headers. `releaseOnArrival(heldRoute, arrivingRoute, scope?)` releases the current hold when an authorized request reaches the named route; script it before that arrival. Rejected requests do not trigger release.

`fault(route, fault)` acts on an arrived request in the required phase. `{ kind: "status", reply: { status: 503, body: { error: "unavailable" } } }` replaces a held reply before headers. `{ kind: "drop" }` drops a connection before headers. `{ kind: "reset" }` terminates a reply after headers, including after body chunks have arrived. Wait for the hold, stall or client observation before injecting the fault. A fault fails with guidance when no request is in the required phase; it does not queue a failure for a future call. Use `scriptFault` to queue a reply for a future call.

`hold(route, scope)`, `stall(route, scope)`, `fault(route, fault, scope)`, `scriptFault(route, fault, options)` accept an optional `{ params: { number: "7" } }`. Every supplied parameter must equal the decoded request parameter. Other resources on the same named route answer normally and do not consume the scoped reply. Scoped holds and stalls return `waiting` and `release`. `hold(route, { once: true, params: { number: "7" } })` holds only the first matching request; later matching requests answer while it remains held. Omit `params` to hold only the first request across the route. Omit `once` to keep holding every matching request until release. Pass the same parameter scope as the third argument to `releaseOnArrival` to release that hold.

Use `scriptFault(route, fault, options)` to install a fault for future authorized matching requests. It returns a control with a narrated `lift` effect. The default strikes once before the route's reply runs; `{ repeat: true }` keeps it installed until lifted. Status faults can repeat too.

A status fault’s `reply` can be a fixed `FakeHttpReply` or a function `(request, now) => FakeHttpReply`. A scripted function runs at arrival, before any hold, using the arriving request and milliseconds from the Effect `Clock` captured when the service was created. A repeating fault rebuilds its reply for every request. An immediate `fault` evaluates its function when injected, using the waiting request and the clock at injection. TestClock stories therefore get deterministic refusal times:

```ts
yield* api.scriptFault("user", {
  kind: "status",
  reply: (request, now) => ({
    status: 429,
    headers: { "x-ratelimit-reset": String(now + 60_000) },
    body: { user: request.params.id },
  }),
});
```

```ts
const outage = yield* api.scriptFault("pull", { kind: "drop" }, {
  params: { number: "7" },
  repeat: true,
});
yield* application.loadPull("7");
yield* outage.lift;

yield* api.scriptFault("comment", {
  kind: "status",
  reply: { status: 503, body: { error: "try later" } },
}, { params: { number: "7" }, phase: "after" });
yield* application.postComment("7", "Ready for review");
```

With `phase: "after"`, the route's reply function runs and applies its effects before the fault strikes. A status fault replaces the reply, a drop closes before headers, and a reset sends the route's status and headers then closes its unfinished body. The comment therefore exists even though the client sees a failure. This lets an application story check retry behavior after a side effect. The default `phase: "before"` skips the reply function when the fault strikes.

All controls validate route names and narrate through the service's story sink. Closing the scope closes active connections and releases holds, stalls and arrival scripts.

A `pages` route accepts a one-based `?page=` query and returns `{ items, next }`, with `next: null` on the last page. No query means page 1; a page past the end returns an empty list; a non-positive or non-integer page gets 400. `api.requests` reads a snapshot of the request log, including rejected and held requests, with `method`, `path` (including query), raw `body` Buffer, `headers`, `params` and `query`.

### 2. Once per feature: traits and verbs

A trait is a line and a change, tagged with a stage:

```ts
export function hasDough(count: number) {
	return bakery.trait("pantry", `the baker has ${count} balls of dough`, (state) => {
		if (count > state.capacity) {
			throw new Error(`the bowls hold only ${state.capacity}`);
		}
		state.dough = count;
	});
}

export function hasFlourDelivered(sacks: number) {
	return bakery.trait("pantry", `the supplier has delivered ${sacks} sacks of flour`, function* (state) {
		const supplier = yield* Supplier;
		yield* supplier.deliver(sacks);
		state.flour = sacks;
	});
}

export function morningShift() {
	return bakery.traits(ovenIsLit(), hasBowls(1));
}
```

`hasDough` is a plain function. `hasFlourDelivered` is a generator because it reaches the `Supplier` service, which the kit's layer provides. `traits(...)` bundles traits into one, so a setup that recurs gets one name. A test may name traits in any order: `[hasDough(6), hasBowls(2)]` fills the bowls only after the kitchen has them.

A trait that throws, fails or dies refuses the setup instead of seeding a state the application could never reach. This package's failing story `bakery.it("marks the trait that refused", [ovenIsLit(), hasDough(4), hasBowls(1)])` asks for more dough than one bowl holds and fails with:

```text
the trait "the baker has 4 balls of dough" refused to set up the bakery: the bowls hold only 3
help: a trait throws when the bakery it asks for cannot exist. Give the test traits that fit together, or fix the trait
      in the bakery story kit if this bakery should be possible.

╭─ test-story: how to read the story below
│ "given" lines are the test's traits, the other lines were told by verbs and engine steps as they ran, and ✗ marks
│ where the test stopped. The traits, verbs and steps live in the bakery story kit that this test imports.
╰─

  given  the oven is lit
✗ given  the baker has 4 balls of dough
         refused at src/test-support/failingStories.ts:15:57
  given  the bakery has 1 bowls

The bakery when the test failed:
{"bowls":1,"capacity":3,"dough":0,"flour":0,"loaves":0,"minute":0,"orders":[],"ovenLit":true,"overfired":false,
"smoking":false,"starter":false}

Rerun: vitest run 'src/test-support/failingStories.ts' -t 'Bakery Story: marks the trait that refused'
```

The first line names the trait and what it threw, which the error also keeps as its `cause`, and the `help:` line says what to change. The `✗` marks the trait that refused, and the line under it points at the spec line that named it. A trait that fails with a string, a plain object or a tagged error prints by its content, never as `[object Object]`, and an interrupted trait stays interrupted.

A verb that a feature adds goes into the kit's `verbs`. It acts through the engine's real entry point and tells a line, so the story shows it.

### 3. In every test: a spec

```ts
bakery.it("tells each step into the story", [ovenIsLit()], function* ({ baker, oven, story }) {
	baker.kneads(2);
	yield* oven.bakesEverything();

	expect(story.lines).toStrictEqual([
		"the oven is lit",
		"the baker kneads 2 balls of dough",
		"1m a loaf comes out of the oven",
		"2m a loaf comes out of the oven",
	]);
});
```

`kit.it(name, traits, body, options)` declares one Vitest test, named after the kit's genre: `Bakery Story: tells each step into the story`. It starts a fresh engine, seeds the traits stage by stage and runs the body with the kit's verbs and the `story`: its `engine`, `lines`, `tell(line)`, `runUntil`, `apply(traits)` and `restart(traits)`. A spec reads the engine through the kit's readouts rather than `story.engine`, so each check names what it observes. The body's second argument is Vitest's test context. A body that yields Effects, such as a verb that runs the engine, is a generator, and one that yields nothing is a plain function. A test that only checks that its traits refuse may leave the body out. `options` is a timeout in milliseconds or Vitest's test options, whose own `tags` join the genre tag when the config declares it. `it.fails`, `it.only` and `it.skip` work as they do in Vitest. `it.runIf(requirement)` takes a requirement `{ configured, requirement }` as `@shivaedev/test` does: an unmet one skips the story and prints `<story name> skipped: <requirement>` to stderr.

`story` in a spec carries the kit's stage and verb types. `Story<Engine, Run, Stage, Verbs>` is the explicit form when a helper needs those controls; an existing `Story<Engine, Run>` annotation remains usable for engine reads, narration and `runUntil`.

`yield* story.apply(traits)` applies more traits to the current engine, using the kit's stage order and running each stage's `after` hook again. Bundles open in place and tell their lines at this point in the story. A refusal marks the mid-story trait that failed.

`yield* story.restart(traits)` creates a fresh engine from the same kit, applies the supplied traits and returns its verbs and `story`. It uses the current test's layer and Scope. Earlier engines stay readable; their resources and the restarted engine's resources close in reverse acquisition order when the test ends.

```ts
bakery.it("compares two ovens and adds dough after baking", [ovenIsLit(), hasDough(1)], function* ({ oven, story }) {
	yield* oven.bakesEverything();
	expect(oven.loaves()).toBe(1);

	const second = yield* story.restart([ovenIsLit(), hasDough(2)]);
	yield* second.oven.bakesEverything();
	expect(second.oven.loaves()).toBe(2);
	expect(oven.loaves()).toBe(1);

	yield* second.story.apply([hasDough(1)]);
	yield* second.oven.bakesEverything();
	expect(second.oven.loaves()).toBe(3);
});
```

A spec starts a story, acts through verbs and checks what a user would see. When it needs a setup or an action the kit lacks, add a trait or verb to the kit instead of building it in the spec.

Use `captureOutcome` from `@shivaedev/test-story/server/captureOutcome.ts` to turn an Effect's outcome into your kit's domain words. Supply `onSuccess(value)`, `onFailure(error)`, `onDefect(defect, cause)` and `onInterrupt()` renderers. Return the value unchanged from `onSuccess` to keep it. `renderOutcome(exit, renderers)` applies the same renderers to an existing native Exit. Expected failures take precedence over defects in a combined Cause; defects take precedence over interruption. Pure interruption calls `onInterrupt`. Capture returns an Effect with no expected error channel and retains the original service requirements.

The general `answered`, `answerOf`, `causeWords`, `resultOf`, `errorWords`, `decodedErrorWords`, `words` and `countWords` helpers live in `@shivaedev/test-story/server/answers.ts`. A kit with its own vocabulary supplies its renderers to `captureOutcome` instead.

For several outcomes after one action, use `outcomes` from `@shivaedev/test-story/server/outcomes.ts`. Each row is `[label, () => readout(), expected]`, where `readout()` returns an Effect. The list states the run order, independently of alphabetical key sorting:

```ts
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";

accounts.it("removing Bob leaves Alice signed in", [bobAndAliceAreSignedIn()], function* ({ remove, request, sessions }) {
	yield* remove("bob");

	yield* outcomes([
		["bob's next request", () => request("bob"), "unauthorized"],
		["bob's sessions", () => sessions("bob"), 0],
		["alice's next request", () => request("alice"), "ok"],
	]);
});
```

A row reads something, or it states a value that the story already holds: `["bob's answer", answer, "unauthorized"]`. `outcomes` builds and runs each readout only when its row starts, so a verb that tells its line before returning an Effect still prints in row order. It compares all results with one native Vitest `toMatchObject`: objects match partially at every depth, arrays keep their length and order, and asymmetric matchers such as `expect.any(Number)` still work. Each expected value is checked against the type its own row reads or holds. Repeated labels remain separate rows. A failing readout keeps its typed error and stops later rows; a mismatch shows a labelled diff and the story report points to the `outcomes` call.

Import `lessThan`, `atMost`, `greaterThan` or `atLeast` from `@shivaedev/test-story/server/outcomeMatchers.ts` to state numeric bounds, including inside nested partial values:

```ts
import { atMost, lessThan } from "@shivaedev/test-story/server/outcomeMatchers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";

accounts.it("removing Bob leaves no sessions within the request budget", [bobIsSignedIn()], function* ({ remove, details, elapsed }) {
	yield* remove("bob");

	yield* outcomes([
		["bob’s account", () => details("bob"), { account: { sessions: atMost(0) } }],
		["request time", () => elapsed(), lessThan(100)],
	]);
});
```

`lessThan` and `greaterThan` exclude the limit; `atMost` and `atLeast` include it. A bound mismatch prints its name and limit beside the received value. For one outcome, keep a plain `expect`:

```ts
accounts.it("removing Bob ends his session", [bobIsSignedIn()], function* ({ remove, request }) {
	yield* remove("bob");

	expect(yield* request("bob")).toBe("unauthorized");
});
```

### Pinning time

Stories and kits never wait on real time: use the [controlled clock](#waiting-for-a-timer) for elapsed time and engine signals for completion. Real sleeps, wall-clock polling, `Date.now()` and real timers in test code are forbidden; a deadline that only bounds failure is allowed.

Pass a UTC `DateTime` as the story's `clock` option to pin time before its wrapper, creation, traits and hooks run. Code that uses `Clock` or `DateTime.now` reads that instant until a verb advances the clock, so records written one after another carry the same timestamp. A story whose claim depends on their order advances the clock between the writes, and the query it reads ends its ordering with a [unique tie-break column](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#newest-rows-per-group-distinct-on-and-grouped-aggregates). Advance the clock with native `TestClock.adjust` in a kit verb, so the spec names the time that passes:

```ts
import * as TestClock from "effect/testing/TestClock";

verbs: (engine, story) => ({
	aDayPasses: () => {
		story.tell("a day passes");
		return TestClock.adjust("1 day");
	},
}),
```

```ts
import { DateTime } from "effect";

app.it(
	"a day later, the worker shows the next date",
	[],
	function* ({ aDayPasses, click, settle, text }) {
		yield* click("button");
		yield* settle();
		expect(text("#worker")).toBe("Worker: since Oct 17");

		yield* aDayPasses();

		yield* click("button");
		yield* settle();
		expect(text("#worker")).toBe("Worker: since Oct 18");
	},
	{ clock: DateTime.makeUnsafe("2026-10-17T12:34:56.000Z") },
);
```

Acquire hosts, workers and screens in per-story Scope so they inherit the story's Clock. An independent runtime or native HTTP handler must capture the Effect Context at acquisition, as with `HttpEffect.toWebHandlerWith(context)` or `Effect.runPromiseWith(context)`. Worker-scoped kit `layer` acquisition stays outside the per-story clock; shared services acquired there do not acquire a new clock for each story. Direct JavaScript wall-time reads are not replaced unless the kit wraps the work in `withControlledDate(effect, now?)` from `@shivaedev/test-story/server/adapters/withControlledDate.ts`, which points `Date`, `new Date()` and `Date.now()` at the story's Clock, or at `now` when given, until the wrapped effect's scope closes. Use it for libraries such as Better Auth or JOSE that read dates outside Effect. Formatting stays with the application, including its locale and time zone.

Long jumps also expire signed-in sessions. With Better Auth, use `signInAgain(auth, userId)` from `@shivaedev/test-kits/identity/adapters/betterAuth.ts` to mint a fresh session on the caller’s Clock for the same user. Pass its returned cookies to the HTTP visitor’s `seedCookies`, or to `seedCookies` for a browser. The starter’s app kit exposes `signsInAgain(name)` for this step. Its TestClock starts at the present by default so Better Auth’s wall-clock endpoints accept minted sessions; an explicit story `clock` still takes precedence.

### Waiting for a timer

Every story uses `watchedClock` automatically, including stories that pin a UTC instant. It instruments the native TestClock and publishes every sleep start as a native `Duration` through its consuming `sleepStarts` stream. Starts stay queued until consumed, so a wait can observe a sleep that began before it subscribed. Each story gets its own queue.

Use `untilTimer(interval)` in a kit verb to wait for the next matching sleep start before advancing time. It consumes starts in arrival order, skipping other durations. Equivalent durations such as `"1 second"` and `"1000 millis"` match. A start records that the sleep was called; it does not mean the timer is still pending. `untilTimer` returns the matching `Duration` and never advances virtual time. Its default deadline is five seconds of live time; pass `{ timeout }` to change it. If no matching sleep starts, it fails with `SignalNotReceived`, naming the missing sleep and the last observation.

`passes(interval, then)` advances the native TestClock by the interval, then awaits the supplied Effect and returns its result. Give it the task's completion signal so the verb waits for what the elapsed time triggers:

```ts
import { Queue } from "effect";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";

verbs: (engine, story) => ({
	untilDeliveryTimer: () => {
		story.tell("wait until the delivery timer starts");
		return untilTimer("1 second");
	},
	twoSecondsPass: () => {
		story.tell("two seconds pass and the delivery completes");
		return passes("2 seconds", Queue.take(engine.delivered));
	},
}),
```

```ts
deliveries.it("delivers after its timer fires", [], function* ({ send, untilDeliveryTimer, twoSecondsPass }) {
	yield* send("parcel");
	yield* untilDeliveryTimer();

	const delivered = yield* twoSecondsPass();

	expect(delivered).toBe("parcel");
});
```

Outside a story kit, `yield* watchedClock` instruments the active native TestClock within Scope; provide the returned value as `Clock.Clock` within its Scope. It preserves the active clock's time, adjustments and `withLive` behavior. Acquire it under `TestClock.layer()` to retain the native scheduler. Sleeps inside `withLive` do not enter the watched queue.

### Pinning a random draw

`randomDraw(draw)` from `server/randomDraw.ts` is a Layer of Effect's `Random` whose every double draw is `draw`, while `Random.nextInt` still draws from the `Random` it replaces. `Random.nextIntBetween`, `Random.nextBetween`, `Random.nextBoolean`, `Random.choice` and `Random.shuffle` read the double draw, so they read `draw` too. Provide it where the kit runs code that jitters, such as a schedule from `backoff` in `@shivaedev/errors`, so a story can state exact waits. `Schedule.jittered` scales each delay between four fifths of it at draw `0` and six fifths at draw `1`, so `randomDraw(0.5)` makes every jittered wait exactly its delay. A trait that wants another draw stores it on the engine, and the verb that starts the jittering work provides `randomDraw` with the stored value:

```ts
verbs: (engine, story) => ({
	reconnects: () => {
		story.tell("the client reconnects");
		return engine.client.reconnect.pipe(Effect.provide(randomDraw(engine.draw)), Effect.forkScoped);
	},
}),
```

### Running the engine

Hooks and verbs wait for real workers through the engine's completion signals: take from a queue the worker offers to, await a Deferred it completes, or use [`until`](#waiting-for-a-signal) on its observable stream. Keep these waits in the kit under domain names. A deadline bounds a failed wait; it never proves completion. For React stories, pass the application's pending signal to a [screen driver](#driving-a-screen), await `settle()` after an action, then read the screen and assert in the spec.

`story.runUntil(condition, { maxSteps })` returns an Effect that asks three questions before every step:

1. `run.failed` returns a sentence: it dies with it, even when the condition also holds.
2. The condition holds: it succeeds.
3. `maxSteps` steps have run, or the kit's `run.maxSteps` when the call names none: it dies with `run.diagnose`.

```text
the bakery ran 12 steps and never reached what runUntil waits for: 1 balls of dough still wait after 12 minutes: the
  sourdough starter never runs out
help: either the bakery never gets there, so check the setup and the engine, or it needs more steps, so pass a larger
      maxSteps to runUntil.
```

That is what `oven.bakesEverything(12)` dies with when the baker keeps a sourdough starter, so the dough never runs out. The typed failures of `step`, `failed`, `diagnose` and the condition stay in the Effect's error channel: a step that fails with `BurntLoaf` gives the test a `BurntLoaf` to assert on. A kit without `run` hooks dies with a message that says to add them.

### Waiting for a signal

Use `until` in a kit verb to consume a native stream through its first matching value. `collectUntil` collects values in arrival order and stops when its predicate matches the collection, including the value that completes it. Supply a name that says what the story is waiting for.

```ts
import { SubscriptionRef } from "effect";
import { collectUntil, until } from "@shivaedev/test-story/server/until.ts";

const ready = yield* until(
	SubscriptionRef.changes(status),
	(value) => value === "ready",
	{ name: "worker ready" },
);
const deliveries = yield* collectUntil(
	deliveryStream,
	(values) => values.some((delivery) => delivery.id === requestedId),
	{ name: "requested delivery", timeout: "2 seconds" },
);
```

The helpers subscribe by running the stream before inspecting its values. Use a stream that includes the current value, such as `SubscriptionRef.changes` or `AtomRegistry.toStream`, when readiness may already hold. They release the subscription on completion or timeout. Their default deadline is five seconds of live time; `timeout` accepts an Effect duration. Only the deadline uses live time: the source keeps the story's clock, and neither helper advances its TestClock.

A deadline or stream ending without a match fails with `SignalNotReceived` in the error channel. Its message names the missing signal, shows the last observation (the collection for `collectUntil`, or that no value arrived), and includes a `help:` line. Source failures pass through.

Use `untilAtom` from `@shivaedev/test-story/server/untilAtom.ts` to wait for an atom's current or next matching value through its registry subscription:

```ts
import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { untilAtom } from "@shivaedev/test-story/server/untilAtom.ts";

const ready = yield* untilAtom(status, (value) => value === "ready", { name: "worker ready" }).pipe(
	Effect.provideService(AtomRegistry.AtomRegistry, registry),
);
```

It releases the subscription on success, timeout or interruption. An `AsyncResult` failure fails the wait with `AtomFailed`, carrying the signal's `name` and native `cause`. A missing match uses the same `SignalNotReceived` diagnostics as `until`.

### Waiting for process output, spans and abandoned requests

Acquire `lineSignals(child.stdout)` or `lineSignals(child.stderr)` in the kit's scoped `create` hook before driving the child. Its `untilLine(matches, options)` waits for a complete line and returns it; `lines` reads the captured lines. It handles lines split across writes, CRLF, UTF-8 characters split across writes, and the final line without a newline. Closing the story scope closes the line reader; the kit owns the child process lifetime.

```ts
import { lineSignals } from "@shivaedev/test-story/server/lineSignals.ts";

const output = yield* lineSignals(child.stdout);
const readyLine = yield* output.untilLine(
	(line) => line === "Worker ready",
	{ name: "worker readiness", timeout: "2 seconds" },
);
```

The OTLP receiver offers `untilSpan(matches, options)` and returns the decoded matching `OtlpSpan`. Use it to wait for a real exporter without polling `receiver.spans`.

```ts
const completed = yield* receiver.untilSpan(
	(span) => span.name === "process-order",
	{ name: "order processing span" },
);
```

`fakeHttpService` exposes two Effect streams of `FakeHttpRequestRecord`: `received` emits once the request body is read and path parameters are decoded, before guards and holds; `completed` emits when the server finishes writing the response, including its body. Receipt includes guard rejections, unmatched routes and malformed path parameters. A held request has arrived without completing; a stalled body has sent headers without completing. Each record's `status` reflects its current state, just like `requests`.

```ts
const arrived = yield* until(
	service.received,
	(request) => request.path === "/orders/42",
	{ name: "order request received" },
);
const completed = yield* until(
	service.completed,
	(request) => request.path === "/orders/42",
	{ name: "order response completed" },
);
```

Import `until` and `collectUntil` from `@shivaedev/test-story/server/until.ts`. To wait for several new arrivals to the same path, drop the already recorded requests before filtering and collecting. Capture this stream before starting the requests:

```ts
const arrivals = service.received.pipe(
	Stream.drop(service.requests.length),
	Stream.filter((request) => request.path === "/orders/42"),
);
yield* collectUntil(arrivals, (requests) => requests.length === 3, { name: "three order requests received" });
```

Both streams replay observations from acquisition to each subscriber independently. A wait can therefore start before or after arrival or completion; observing one request does not consume another observer's signal. Use different predicates to wait for individual requests, or drop earlier observations as above when requests share a path. These waits use `until`'s live-time deadline and `SignalNotReceived` diagnostics.

`untilAbandoned(matches, options)` returns the request record when the connection closes before its response finishes, including a held request or a stalled response body. Completed responses do not emit this signal, and abandoned responses do not emit `completed`. An unfinished connection closed by a scripted fault also qualifies; the signal observes the connection, not who closed it.

```ts
const abandoned = yield* service.untilAbandoned(
	(request) => request.path === "/orders/42",
	{ name: "abandoned order request" },
);
```

All three adapters retain observations from acquisition, so a wait can start before or after its matching event. Each wait observes independently. They use `until` and its live-time deadline and `SignalNotReceived` diagnostics. Ending child output without a match fails immediately with the last line; a missing span or abandoned request fails at the deadline with the last observation. A silent source reports that no values arrived.

### Running git in a temporary repository

A kit that runs git, in its own setup or through the program under test, must give the same result on every machine and from every caller. Without isolation, git reads the developer's global and system configuration, so a global hooks path, commit signing or a commit template changes the story, and when the tests run from a git hook, the `GIT_DIR`, `GIT_INDEX_FILE` and `GIT_CONFIG_PARAMETERS` that hook exports point git at the outer repository. Run every git command of a kit through `isolatedGit(cwd, args)` from `@shivaedev/test-story/server/isolatedGit.ts`. It is an Effect that runs git through `runCommand` from `@shivaedev/command/runCommand.ts` and succeeds with `{ exitCode, stdout, stderr }` whatever the exit code, so the kit decides what a failure means. It requires `ChildProcessSpawner` from `effect/process`; give the kit `NodeServices.layer` from `@effect/platform-node` as its `layer`.

```ts
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";

const run = yield* isolatedGit(repository, [
	"-c",
	"user.name=Story",
	"-c",
	"user.email=story@example.com",
	"commit",
	"--quiet",
	"--message",
	"Add the README",
]);
if (run.exitCode !== 0) {
	return yield* Effect.die(new Error(`git commit failed: ${run.stderr}`));
}
```

The git process reads no global or system configuration and inherits none of the variables git clears when it enters another repository (`git rev-parse --local-env-vars`), nor the author and committer a hook exports; it keeps the rest of the test process's environment as it is when git starts, such as `PATH`, `HOME` and a variable the story stubbed. Give the commits an identity with `-c user.name=… -c user.email=…` or the repository's own config.

To hand a configuration on purpose, pass it as the third argument: `isolatedGit(app, ["commit", "-m", "Initial app"], { GIT_CONFIG_GLOBAL: guardConfig })` runs with that global configuration, because handed variables apply after the isolation. For the program under test, `isolatedGitCommand(["pnpm", "install"], handed)` returns the same isolation as an `env` command line to spawn, and `isolatedGitEnvironment(handed)` returns it as variables, with `undefined` for each variable to remove, for a spawn's `env` or for stubbing the test process's own environment.

### When a story fails

After the engine has been created, a failing story test adds the story to its first error, as in the examples above:

- a short guide to reading the story, in a box;
- every line in order, traits marked `given`;
- `✗` after the last line, on the trait that refused, or alone when the test failed before the story told a line, and under it the spec line where the test stopped or that named the refusing trait;
- the engine's state from `inspect` as JSON, broken between its fields to fit 120 columns. State longer than 2,000 characters is written to `node_modules/.cache/test-story/` under the working directory, and the failure names the file. If writing fails, the report keeps the story and shows the filesystem error;
- the command that reruns the test, with `-t` on a second line when one line would pass 120 columns.

A story also fails when Effect's default logger prints `Unhandled error in atom finalizer` through `console.log` while it runs, including while its scope closes and its kit disposes an atom registry. Effect logs that line and carries on, so without the check a finalizer that reads an atom from a disposed registry would leave the story passing. The failure shows the first logged error and how many there were. A kit that spies on `console.log` and calls through keeps the check; a spy that replaces `console.log`'s implementation hides the line from it, so record console output without silencing it.

The package wraps between words or JSON fields toward 120 columns and prints the story's own lines whole. An indivisible word, field or rerun command component can exceed that width. A passing test adds nothing. A typed failure with no message, such as an `after` hook's `NoBowls`, prints by its tag.

### Library package kits

A library package has an engine too: its own services or Layer under test. Keep its kit in `src/test-support/`, acquire the real services in `create` or a trait inside the story's per-test Scope, with their dependencies supplied by the kit's `layer`, and use real PostgreSQL wherever the package touches it. Traits seed that engine in domain words; each verb calls one action on the package's public API or reads one observation from that same engine. Verbs never create a fresh service just to run a scenario and return its measurements. The same division applies as for an application: the kit owns setup and wiring, and a spec names traits, shows every action through verbs and states each expectation. Following the [root test guidance](https://github.com/ShivaeDev/platform/blob/main/AGENTS.md), a pure function with no engine behind it gets a plain Vitest test in a `.unit` file, such as `parse.unit.test.ts`, which Quality checks reaches no engine and mocks nothing. Never wrap a pure function in a story that ignores its kit.

The [`backfill` kit](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/src/test-support/migrationStory.ts) in `test-sql` is a library example. Its `create` returns the package's `migrationSteps(migrations)` API, its worker Layer provides PostgreSQL, and `around: withIsolatedDatabase` isolates each story. The `oldSchema` and `existingContacts` traits put contacts with email addresses into the old schema; the `backfill` verb calls `steps.migrateToLatest`. Its [story](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/src/server/migrationStory.spec.ts) proves that those existing addresses survive the migration into a new table. It runs only when `PLATFORM_TEST_SQL_TEST_DATABASE_URL` is configured; a skipped story proves nothing.

A fake belongs only at a true external boundary, wired in `create`; keep the package's own engine real. The [resume kit](https://github.com/ShivaeDev/platform/blob/main/packages/contract/src/test-support/resumeStory.ts), for example, creates synthetic browser and native event sources while running the package's real `appResume` and `resumeSignal` API.

### Whole-stack application kits

Keep one kit in the application’s `test-support/`. `test` owns Vitest registration, worker Layer acquisition, the per-test Scope, cancellation and clock selection. `test-story` owns engine creation, staged traits, verbs and narration. The application owns database lifecycle, migrations, isolation, seeds, actual server/client wiring and screen interactions.

Set `runIf` in the kit definition to gate all its stories once. It takes a requirement `{ configured, requirement }` that names what the kit needs, such as the result of test-sql's `postgresTestUrl(name)`: pass `runIf: postgresTestUrl("TEST_DATABASE_URL")` and the kit runs when the URL is configured. When a requirement is unmet, the first story the kit declares prints one line to stderr, `<kit name> skipped: set TEST_DATABASE_URL to run it against PostgreSQL`, once per kit in each test file however many stories it declares; Vitest shows it even though skipped stories pass. A composed kit takes the first unmet requirement of its parts and prints its own name. When the requirement is unmet, `it`, `it.fails`, `it.only`, `it.skip` and `it.runIf` all register skipped stories without acquiring the worker Layer or running `around`, creation, traits or bodies. A skipped `it.only` does not focus the file. When it is met or omitted, each variant keeps its usual Vitest behavior, including explicit skips and `fails` inverting a failure. Per-story requirements can skip more stories; they cannot enable a disabled kit. The engine, traits, verbs and services remain inferred from the definition.

The [order feature kit](https://github.com/ShivaeDev/platform/tree/main/packages/react/src/test-support/order-example) is an example: it runs the feature’s services, repository, contracts, JSON serialization and authentication middleware over the application host's WebSocket RPC transport with cookie sessions.

For full-app stories that always use the migrated template, use `around: withIsolatedDatabase` from `@shivaedev/test-sql/server/withIsolatedDatabase.ts` with a PostgreSQL test layer prepared from the application's migrations. Each story gets a database cloned from that template, and HTTP and worker pools commit into the same clone. The clone is dropped after scoped hosts and pools close. The starter's [application kit](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/application.ts) uses this isolation path.

When traits choose an empty or migrated starting database, use test-sql's [`storyDatabase`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#choose-an-empty-database-per-story-or-trait) controller instead. Return its `acquire` Effect from a database stage's `after` hook, before the stage that starts the application. A Context returned by an `after` hook augments the existing services for later traits, hooks, verbs and the body, replacing services with the same keys. Stage-provided services are inferred for those consumers; creation still requires worker services. Scoped resources retain the Context in which they were acquired and close in reverse acquisition order, so application teardown can query its clone before the clone's connections close.

For repository-level tests on a migrated template, `withTestTransaction` from `@shivaedev/test-sql/server/withTestTransaction.ts` provides rollback isolation when all work uses its transaction connection. See the [database test helpers](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md) for template preparation and both wrappers.

React screen traits acquire roots in Scope and use a fresh native atom registry for each screen. Cleanup unmounts roots before disposing registries and servers. Screen verbs dispatch DOM events; the screen driver's `settle()` waits on the application's pending signal and flushes React before readouts. Keep the kit’s controlled clock for HTTP and DOM stories too; advance timers through verbs and observe completion signals. `runUntil` is for engines with a meaningful step hook. Creation forms use the same pattern with `useCreate` from `@shivaedev/react/client/create.ts`.

For cookie sessions, use the DOM host setup below. Native `RpcTest` can exercise handlers in faster local stories, but omits serialization and transport. An `inspect` hook may read engine state through an Effect or generator, using the kit’s layer before the story’s Scope closes.

### DOM stories with cookie sessions

Install `happy-dom` as a dev dependency. Select the `@shivaedev/test-story/server/adapters/domEnvironment.config.ts` Vitest environment for DOM tests that start their host in the same process:

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		environment: fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts")),
	},
});
```

The environment keeps Node's global `fetch`, `Request`, `Response`, `Headers`, `AbortController` and `AbortSignal` for the in-process host. The separate `window` keeps happy-dom's constructors and cookie jar. Its asynchronous HTTP requests use Node fetch through the same `outbound` dispatcher, including XMLHttpRequest. Synchronous document HTTP requests are refused. Quality's shared [test projects](https://github.com/ShivaeDev/platform/blob/main/packages/quality/src/adapters/testProjects.ts), which the starter's Vitest config uses through `appTestConfig` from `@shivaedev/build/adapters/appTestConfig.ts`, select this environment only for the `dom` project. Use Vitest's standard forks or threads pool.

`domFetch(baseUrl)` from `@shivaedev/test-story/server/domFetch.ts` sets the document's location to the real HTTP host and returns a document fetch that resolves relative request strings against that URL. It translates Node `Request` and `Headers` inputs for happy-dom. Responses have happy-dom's status, headers and body methods; they are not instances of Node's global `Response`. The document keeps and sends cookies, including HttpOnly session cookies. Keep the default `same-origin` credentials policy for same-origin requests, and pass this fetch explicitly to browser clients, such as Better Auth's `fetchOptions.customFetchImpl`. The host uses global Node fetch without browser cookies.

The returned fetch also exposes `pending`, a native `Stream<boolean>` that starts with the current busy state and stays true until every outstanding call resolves or rejects, including cancellation. Pass `fetch.pending` as the screen driver’s `transport` (alongside application activity) or `pending` to settle on document requests. Completion means response headers arrived, not that a streaming body was consumed.

Call it in the kit's `create` hook after starting the host:

```ts
import { createAuthClient } from "better-auth/react";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";

const cookieApp = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const { baseUrl } = yield* startHost();
		const fetch = domFetch(baseUrl);
		const client = createAuthClient({ baseURL: baseUrl, fetchOptions: { customFetchImpl: fetch } });
		return { client, fetch };
	},
	layer: postgres,
	name: "cookie auth",
	stages: ["account"],
	verbs: ({ client, fetch }, story) => authVerbs(client, fetch, story.tell),
});
```

`startHost`, `postgres` and `authVerbs` are application plumbing. Actions in `authVerbs` perform requests, and readouts return response data for assertions in the spec. A sign-in story drives its real sign-in flow; feature stories start from a faked signed-in precondition as described in the shared skill.

#### Seeding a signed-in precondition

`seedCookies(cookies)` from `@shivaedev/test-story/server/adapters/seedCookies.ts` returns an Effect that seeds the current happy-dom window's cookie container, including HttpOnly cookies. Call `domFetch(baseUrl)` first so the document and requests use the same origin. Each cookie has `name` and `value`, with optional `domain`, `path`, `httpOnly`, `secure`, `sameSite` (`Lax`, `Strict` or `None`) and `expires` (Unix seconds). Better Auth's test-utils login cookies fit this shape directly.

```ts
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";

const { cookies } = yield* signedInUser(testAuth, {
  email: "alice@example.test",
  name: "Alice",
});
yield* seedCookies(cookies);
```

`testAuth` is a test-only auth instance configured with `testUtils()` from `better-auth/plugins` and the real host's database, secret and cookie policy. The seeded session travels on the document's fetch and stays hidden from `document.cookie` when HttpOnly. Use `http://localhost:<port>` for local DOM hosts with secure cookies: happy-dom matches secure cookies on localhost, but not on `http://127.0.0.1`. The listener can still bind to `127.0.0.1`.

#### Social sign-in through an outbound provider

Happy-dom's detached window records a location change without loading the next document. `domNavigate(url?)` from `@shivaedev/test-story/server/adapters/domNavigate.ts` returns an Effect that performs that load for `url`, or for the location the window has when the Effect runs: it follows HTTP redirects through the document transport, keeps cookies for each destination, sets the final location, writes the returned HTML and succeeds with the happy-dom response. Yield it after the sign-in client has set the provider location, and before checking the returned page. An unrouted external redirect fails with its hostname.

The identity package's [social application kit](https://github.com/ShivaeDev/platform/blob/main/packages/identity/src/test-support/better-auth/socialApp.ts) runs a fixture Better Auth host on real PostgreSQL with a fake GitHub provider. Its `create` hook acquires the provider and uses scoped `routeOutbound` routing for both `github.com` and `api.github.com`. The fake's authorize endpoint returns the application's callback URL with the received state and a test code. The real callback exchanges that code and fetches the user against the fake, creates the account and session in PostgreSQL, and redirects to the signed-in page.

The kit creates a Better Auth client whose `customFetchImpl` is `domFetch(baseUrl)`. The story calls `aliceSignsInWithGitHub`, which starts the sign-in that sets the provider location and then runs `domNavigate`, and reads the session the document's cookie carries. The provider is `fakeOauthProvider` from `@shivaedev/test-kits/identity/oauth.ts`, built on `fakeHttpService`. The authorize, token and user requests at the fake and a later session response provide evidence across the provider and application boundaries. The kit does not copy cookies into request headers.

```ts
socialApp.it("GitHub sign-in creates Alice's session", [], function* ({ aliceSignsInWithGitHub, pagePath, sessionEmail }) {
	yield* aliceSignsInWithGitHub();

	expect(yield* sessionEmail()).toBe("alice@social.test");
	expect(yield* pagePath()).toBe("/signed-in");
});
```

`domFetch` defaults to the current window and its cookie jar. The DOM environment keeps one window per test worker, shared by the test files that worker runs. Every story starts and ends on a blank document at the environment's address, with the document requests and timers an earlier story left aborted, no cookies, `localStorage` or `sessionStorage`, and every React context back at its default with no renderer mark, which a server render otherwise leaves behind. A story never sees the page, session or context value an earlier story or file left, and a test file loads against the environment's address. Run stories using that window serially and let the application's cleanup close its host. Cookies follow hostnames, not listener ports, so a different loopback port alone does not isolate accounts within one story.

#### Several members on one host

Use `memberScreens` from `@shivaedev/test-story/server/adapters/memberScreens.ts` inside a DOM kit's `create` hook. Supply `baseUrl`, `mount(member)` returning an Effect, and `verbs(member, tell)` returning that member's verbs and readouts. Each `MemberScreen` carries its `name`, `cookie`, `fetch`, `registry` and `root`. Mount the application into that root with that registry, give its auth and HTTP clients the member's fetch, and give a client that opens a socket the member's `cookie` header. Cookie contexts are independent even when every member uses the same host. Each member's screen driver finds dialogs inside that member's root and body portals linked by an element in that root through `aria-controls`. Give body portals unique IDs and point each member's trigger at its own dialog. Unlinked body dialogs remain outside member screens; standalone drivers can find document-wide portals.

A trait calls `yield* members.open("ada", cookies)` with a minted session's cookies. The kit's verbs hook returns `members.verbs(story.tell)`, exposing `as("ada")` to the spec. Member narration includes the name. The calling Scope closes every cookie context, disposes every registry and removes every root. Register renderer unmounting in the mount hook with `Effect.acquireRelease` so it runs before the registry and root are released.

```ts
sharedLists.it("grace sees ada's addition", [signedInMembers("ada", "grace")], function* ({ as }) {
	yield* as("ada").enter("input", "Bread");
	yield* as("ada").submit();
	yield* as("ada").settle();
	yield* as("grace").click({ role: "button", name: "Refresh" });
	yield* as("grace").settle();

	expect(as("grace").text("output")).toBe("grace's list: ada: Bread");
});
```

### Rendering React components

Use `render`, `act` and `captureReactWarnings` from `@shivaedev/test-story/client/adapters/react.ts` in happy-dom tests, and `reactAct` from `@shivaedev/test-story/client/reactAct.ts` wherever a kit would call React's `act`. Wait for engine signals and use the [screen driver's `settle()`](#driving-a-screen) before asserting rendered results. Install the optional peers when using this module:

```sh
pnpm add --save-dev react react-dom @effect/atom-react @types/react @types/react-dom happy-dom
```

`render(node, options?)` is an Effect that needs a `Scope`: `yield* render(node)` attaches a React root with its own native atom registry, and closing the scope unmounts it. The view's `render(nextNode, { transition? })` is an Effect that renders into the same root and registry inside React's `act`, and inside `startTransition` when `transition` is true. Its `unmount` Effect disposes the root, registry and container; yield it only to observe the screen after an unmount mid-story, because a second unmount, including the scope's, does nothing. `act(effect)` runs an Effect inside React's `act`, for a step that changes what React renders. `captureReactWarnings` acquires a scoped readout of console warnings and caught React errors. `reactAct` and `act` set React's `IS_REACT_ACT_ENVIRONMENT` only while they run, as React Testing Library does, so an update a live screen receives between steps draws no missing-`act` warning; a kit sets no such flag itself. Every DOM story runs under a console error guard: it fails when it logs any console error, when an error boundary catches an error it did not declare, or when an error it declared never arrives. Declare one with `yield* expectCaughtError(matches)` from `@shivaedev/test-story/server/consoleErrorGuard.ts` in a verb or story body, which reads the story's guard from its environment, and pass the handler it returns as the root's `onCaughtError`. A kit that renders the server's markup in the story's own process wraps that render in `inServerRender(effect)` from `@shivaedev/test-story/server/domDocument.ts`. It puts React's contexts back the way a separate server process would leave them, so the browser render that follows reports no second renderer. The [React render testing guide](https://github.com/ShivaeDev/platform/tree/main/packages/react#render-tests-in-happy-dom) shows the helpers with a native RPC component and explains the act wait and error declarations.

### Mounting a fresh app

Acquire `mountApp({ create, render })` from `@shivaedev/test-story/server/mountApp.ts` in a DOM kit's `create` hook. Each acquisition runs the application's `create` Effect and mounts its React node with a fresh atom registry and root. The result exposes `app` and the view's `container`, `registry`, `render` and `unmount`. Scope unmounts the view before releasing resources acquired by `create`. Put clients and mutable application state in that Effect; imports can stay at module level without `vi.resetModules()`.

```ts
const view = yield* mountApp({
	create: Effect.sync(() => makeNotesApp(host.url)),
	render: (app) => createElement(NotesApp, { app }),
});
```

Stories can edit and save through this view while the next story starts with its own client, query cache and inputs. `mountApp` does not reset state that an application keeps outside its factory.

### Driving a screen

Acquire `domPage(url)` from `@shivaedev/test-story/server/domPage.ts` in the DOM kit's `create` hook before mounting a page that calls global `fetch`. While its Scope is open, string URLs resolve against the window's current address, including after navigation. Native `URL` and `Request` inputs and fetch options pass through to the existing Node transport. Closing the Scope restores global fetch and the previous page address; outside it, relative global fetch URLs keep Node's behavior. This helper uses the single shared window, so acquire and close pages serially.

`domHistoryIndex()` from `@shivaedev/test-story/server/adapters/domHistoryIndex.ts` returns how many entries the document's history holds before the current one, which the History API does not say, and `domHistoryAddresses()` from the same module returns their addresses, the oldest first. A kit that stands in for a browser's or a phone's back button compares it with the index at which the page opened.

```ts
const page = yield* domPage(`${host.url}/notes`);
const driver = screenDriver({ act, transport: page.pending, root: view.container, tell: story.tell });
```

Pass the page's native `pending` stream as the driver's `transport` option to wait for global fetches to the page's origin to resolve or reject, including requests sent by `useBrowserErrors`. After a page action, `yield* driver.settle()` waits for every outstanding request to the page's origin without sleeping. The host and its workers run in the same process and share the global fetch, so requests to other origins, such as a job's call to a held fake provider, pass through uncounted: a story can open and settle a page while that work stays held. This counts fetch completion at response headers, not consumption of a streaming response body, and does not supply the document cookie jar; keep using `domFetch` for clients that need that document transport.

`screenDriver(options)` supplies DOM verbs and readouts for a kit's `verbs` hook. Give it the mounted `root` (or a getter for a root that navigation replaces) and the story's `tell`. Supply at least one of `pending`, `activity` or `transport` for `settle()`. DOM actions, lookups and synchronous readouts work without these signals. Without any completion signal, `settle()` fails immediately in its error channel with `MissingScreenPending`, exported from `server/screenDriver.ts`, even when the screen is idle.

To use `settle()`, supply a native `Stream<boolean>` as `pending`, emitting the current pending state on subscription and every subsequent change. For example, a package that tracks work in a native `SubscriptionRef<boolean>` supplies `pending: SubscriptionRef.changes(requests.pending)`. For a native boolean atom, use `AtomRegistry.toStream(view.registry, pendingAtom)` from `effect/reactivity/AtomRegistry`. Keep pending true until the resulting screen work is ready to render. Settlement keeps its `Effect<void>` type with no typed errors and waits until the stream emits false; DOM mutations also wake the driver, and repeated identical renders never count as completion. `find()` waits for pending work to finish and its target to appear, reacting to both signals and mutations.

A `pending: () => boolean` sampler remains available for packages whose pending work completes with a DOM mutation. It is sampled after the initial renderer flush and on mutations, without a polling timer. Use the stream when pending can become false without changing the DOM.

```ts
import { SubscriptionRef } from "effect";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

verbs: ({ view, requests }, story) =>
	screenDriver({
		root: view.container,
		pending: SubscriptionRef.changes(requests.pending),
		tell: story.tell,
	});
```

A `ScreenSignal` from `server/screenSignal.ts` is a native `Stream<ScreenSignalState>` with a `current` Effect. Each state reports `pending` until screen work is ready to render. Any engine can supply this shape; waits observe it without knowing which engine produced it.

For a real contract client, project its native activity with `activityScreenSignal`. Combine it with application work and transport requests when a screen uses all three:

```ts
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

const screen = screenDriver({
	act,
	activity: activityScreenSignal(clientActivity(client)),
	pending: SubscriptionRef.changes(app.pending),
	transport: page.pending,
	root,
	tell,
});
yield* screen.click({ role: "button", name: "Save" });
yield* screen.settle();
expect(screen.text("output")).toBe("Saved title");
```

`settle()` waits until every supplied source is settled together, then flushes the renderer before returning. A source that becomes busy while another finishes keeps the wait open. `pending` and `transport` each accept the same sampler, boolean stream or `ScreenSignal` shape; `activity` accepts a `ScreenSignal`; contract owns the projection from native `ClientActivity`. It observes changes from all three without sleeps, quiet windows or polling. `activityScreenSignal(clientActivity(client))` waits for commands until they are reflected, for each mounted query's first result, for the answer to a refresh or retry the screen started and, once the page resumes, for the answer of each live query that the resume reopened. A command is reflected when every live query open on the screen shows the server's state after it, so `settle()` after a save returns with the saved value on the screen, and a command that changes nothing settles without an update. A live query whose server rerun another viewer caused is normal screen state and keeps no wait open. Contract uses its query/command declarations, so kits list no queries as settling exceptions. `find()` waits for settled activity and a matching target, including a target rendered by a later DOM mutation. To wait for a particular changed value, use `findText()`.

`sync({ timeoutMs }?)` waits for a write the screen's client did not make, such as another viewer's save or a finished job. Supply the driver's `sync` option, an Effect that completes once the screen's live queries show every change committed before it; `screenSync(client, registry)` from `@shivaedev/contract/screenSync.ts` builds it from a `makeClient` client and the view's registry. The verb runs that Effect inside the renderer's `act`, then settles the screen. A held server rerun keeps the current value visible and the wait open. If the sync does not complete within the driver's `timeoutMs` the verb dies with the screen's text, and without the `sync` option it fails with `MissingScreenSync`. `settle()` and `sync()` rely on a host that confirms commands, which the application host does; against a host that confirms nothing, a command counts as reflected at its reply. To assert which kind of update arrived, read the transport with `browserReads` below; the driver only waits.

```ts
const screen = screenDriver({ act, activity: activityScreenSignal(clientActivity(client)), root, sync: screenSync(client, view.registry), tell });
yield* anotherViewerSaves("Shared title");
yield* screen.sync();
expect(screen.text("output")).toBe("Shared title");
```

For screens with runtime timers, acquire `const clock = yield* watchedClock` from `server/watchedClock.ts` during kit creation and pass `clock` to `screenDriver({ act, clock, pending, root, tell })`. Supply that same Clock to the application's atom runtime. While the supplied completion sources are busy, screen waits advance to the next registered sleep inside the supplied renderer `act`, then check completion again. Canceled sleeps are removed. A debounced search can therefore use `enter` followed by `settle` without a real wait or its debounce duration in a kit verb. Clock advancement is opt-in; the driver leaves time alone without `clock`. It advances the shared clock, including other scheduled work, so use explicit `clock.adjust(duration)` inside `act` when a story needs to observe a time boundary, such as holding a diary row for a long press.

`click(selector)`, `enter(selector, value)`, `select(selector, value)`, `focus(selector)`, `blur(selector)`, `pressKey(selector, key, options?)`, `hover(selector)` and `submit(selector = "form")` return Effects. Selectors identify exactly one descendant of the root or a dialog portalled into its document (owned by that member for `memberScreens`); missing or ambiguous controls fail. Hidden targets and targets inside hidden ancestors refuse actions and readouts. Text entry focuses an input or textarea and dispatches input and change events. Select focuses a native `<select>`, sets an available option value and dispatches change inside `act`. Disabled controls refuse clicks, entry and selection, inert ancestors also prevent form submission, and read-only fields refuse entry. Actions do not wait for settlement, so a story can release a held request before calling `settle()`.

`focus` and `blur` move native focus, including React focus and blur handlers when `act` is supplied. `pressKey` dispatches bubbling, cancelable keydown and keyup events to the target; pass `KeyboardEventInit` options such as `{ ctrlKey: true }` for modifiers. It does not synthesize text entry or browser default actions. `hover` dispatches pointer and mouse over, enter and move events, including React hover handlers. Each action narrates its target, such as `{ label: "Name" }` for a field or `{ role: "button", name: "Help" }` for anything else.

`selection(selector)` synchronously reads a native select as `{ value, options: [{ value, label }] }` and narrates the readout. Option labels use a nonempty `label` attribute, otherwise their text. A non-select target fails.

`within(container)` returns the same driver scoped to that container, including nested `within` calls. Pass a selector, a target or an `HTMLElement`. Selector and target containers must resolve to one rendered descendant and use the usual missing or ambiguous target diagnostics. For example, `within({ role: "region", name: "Billing" }).click({ role: "button", name: "Save" })` can address a Save button when Delivery has an identical button. A scoped driver searches only that container, including when the container is a portalled dialog. Settlement keeps the original pending signal and error type.

`dialog(target)` searches under `body` for exactly one visible native dialog, `role="dialog"` or `role="alertdialog"` matching a selector or role/name target, then returns a driver scoped to it. It keeps the original driver’s member ownership, renderer and pending signal, including through nested scopes. For example, `screen.dialog({ role: "dialog", name: "Preferences" }).click({ role: "button", name: "Confirm" })` acts only inside that screen's Preferences dialog, even when another member has an identically named body portal. The member's trigger must link a body portal through `aria-controls`.

`text(selector?)` reads visible HTML text from the selected element or the whole root. Block boundaries (using CSS display) and `<br>` separate adjacent text with a newline when there is no existing whitespace; inline text, including emphasis, stays joined. A card's title, message and action read as separate parts. Text transforms and layout wrapping are not applied. `value(selector)` returns the current input or textarea value. Both narrate what they read through `tell` and leave assertions to the spec. Entry narration omits the supplied value.

`labelledText(label)` reads visible text from one element named by `aria-label`, `aria-labelledby` or a native form label. It accepts an exact string or a regular expression and fails for missing, hidden or ambiguous readouts. For example, `labelledText("Summary")` reads a labelled region without needing its role or CSS selector.

`fieldError(selector)` reads the error a native field shows, usually by its `{ label }`. While the field has `aria-invalid="true"`, the error is the visible text of the elements its `aria-errormessage` names; otherwise it is the field's accessible description, as `aria-describedby` builds it. A field that shows neither reads as an empty string, so `expect(fieldError({ label: "Email" })).toBe("Enter an email address")` needs no selector into the form's markup.

`table(label)` finds a native HTML table by its accessible name, including a heading referenced through `aria-labelledby`, and returns an array of rows, each an array of visible cell text. Header and body rows retain DOM order; hidden rows, cells and nested hidden text are excluded. For example, `table("Ready deliveries")` returns `[["City", "Status"], ["London", "Ready"], ["Paris", "In transit"]]`. Strings match exactly and regular expressions match the table's name. These readouts narrate their results through `tell` and leave assertions to the spec.

Every verb except `dialog` takes a selector or a `ScreenTarget` object, and each element has one name in every verb: a native form control by its label, everything else by role and name. `{ label: "Password" }` or `{ label: /email/i }` reaches one visible native input, textarea or select whose computed accessible name, from a `<label>`, `aria-labelledby` or `aria-label`, matches. It reaches password, date and time inputs, which have no ARIA role, and ignores buttons and other elements that share the name. A missing, hidden or ambiguous label fails with its match count, and narration names the field, such as `enter a value in field labelled "Password"`. The field verbs `enter`, `value`, `fieldError`, `select`, `selection`, `focus` and `blur` take only a selector or a label, typed as `ScreenFieldTarget`.

`{ role: "button", name: "Save" }` reaches every element except a native form control: a role and name that match a native input, textarea or select fail at once, without waiting in `find` or `gone`, with a help line that names the field's label instead. The role and computed accessible name must match exactly when strings are used; regular expressions match the name. An alert without an accessible name can instead match its visible text. Like Testing Library's role queries, these targets exclude hidden elements, including `aria-hidden` ancestors. Missing or ambiguous targets fail with the requested role, name and the visible candidates on screen. Narration names the role and name instead of a selector.

`find(target, { timeout }?)` returns an Effect that waits for exactly one matching rendered element and returns that `HTMLElement`. It accepts the same selectors and targets as the actions and narrates the lookup. Its normal live-time budget is 3 seconds, configurable with the driver's `timeoutMs`. While the screen shows a rendered, accessible loading indicator (`role="status"`, `aria-busy="true"`, `Loading…` or `Loading...` text) or an open dialog, the default wait extends to a total of 10 seconds, configurable with `loadingTimeoutMs`. This lets screen transitions take longer on loaded runners. The root and portalled dialogs count; `within` keeps loading detection inside its scope. Once the normal budget has passed, an idle screen without the target fails immediately with the usual target diagnostics, including visible candidates for role and name targets. A per-call `timeout` sets a hard deadline in milliseconds, including while loading.

`findText(text, { timeout }?)` waits for one visible element with matching text, returning the deepest matching `HTMLElement`. It shares `find`'s loading-aware budget and explicit timeout behavior. Strings match exactly after whitespace normalization; regular expressions also work. Inline markup stays joined and hidden text is excluded. Separate visible matches are ambiguous, and a timeout names the text being awaited.

`gone(target, { timeout }?)` waits until no rendered element matches the selector or target. It accepts an already absent target and observes removal and hiding through DOM mutations, without polling. Like `find`, both waits also observe a supplied pending signal and wait until it is idle.

`navigatedAway(prefix, { timeout }?)` waits for a page departure: until the document's URL starts with the expected destination prefix, such as `https://identity.example/authorize`, or a same-site path such as `/sign-in`, which it resolves against the page's URL when the wait starts. Use it for a redirect made outside React, such as Better Auth assigning `location.href` after sign-out or email verification. It accepts navigation that already happened and observes happy-dom location assignment, including `assign` and `replace`, without polling or waiting for app work to settle. A timeout reports the prefix and current URL. The temporary location observer is released on completion, timeout or interruption. These waits use the driver's `timeoutMs` unless a per-call `timeout` overrides it.

`accessible(selector)` returns `{ name, role }` computed by `dom-accessibility-api`, including native roles and label references that take precedence over `aria-label`. It narrates the readout and uses the same single rendered target checks as other readouts. Assert on this result when checking a control's accessible name; reading its raw attributes does not compute that name. This DOM computation does not inspect a browser's accessibility tree or prove speech from a screen reader.

`accessible(element)` uses the same computation on an `Element` the kit already holds and tells no story line.

For React, pass `act: reactAct` from `@shivaedev/test-story/client/reactAct.ts`. The adapter wraps each action and flushes renderer work before checking the pending signal, including while waiting for an asynchronous response. The driver itself has no renderer dependency.

Settlement has a live-time limit of 3 seconds, configurable with the driver's `timeoutMs` or per call with `settle({ timeoutMs })`, and fails with the current screen text and advice when that limit expires. Use the DOM environment above and scoped `routeOutbound` routing to reach `fakeHttpService`; the driver does not install another transport. The driver acts on happy-dom over loopback HTTP; it does not drive a real browser.

### Counting a page's live reads

Acquire `browserReads` from `server/browserReads.ts` in the browser story kit's `create` hook. Give it the page's contracts and the `protocol` its client talks over, normally the `protocol` of the `httpVisitor` that opens the page, which carries the visitor's cookies, Host and Origin. Then pass the observer's `protocol` to each `makeClient` used by that page. Those clients share one socket per session identity. When the page signs in or out and updates the client's live identity, the client opens a socket for that session, and the same readout keeps counting across both sockets. The observer's `protocol` is a session identity factory; pass it directly to `makeClient`, or call `observed.protocol(identity)` when building a native Layer yourself. A kit that instruments the transport itself passes its own native `RpcClient.layerProtocolSocket` Layer.

```ts
const visitor = yield* httpVisitor(upstream);
yield* visitor.seedCookies(account.cookies);
const observed = yield* browserReads({ contracts: [Notes], protocol: visitor.protocol });
const client = makeClient({ notes: Notes }, { protocol: observed.protocol, url });
```

Expose `observed.readCount`, `observed.reads`, `observed.hints` and `observed.watchHints` through the kit's verbs. `readCount()` counts query requests and `$changes` subscription openings; `readCount("notes.list")` selects one tag. `reads()` returns their `tag`, encoded `payload` and `kind` (`"query"` or `"subscription"`), in send order. Commands and protocol acknowledgements do not count. `hints()` returns pushed `Result`, `Unchanged` and `QueryReadDenied` updates. Server reconciliation sends current query values without client read requests. Assert those values or the rendered screen.

`observed.subscriptions()` returns each opening's `tag`, encoded `payload` and `state`: `"open"`, `"answered"` after its first streamed value, `"refused"` with `refusalTag` from a tagged failure Exit, or `"closed"` when the stream completes empty, dies or disconnects before answering. A refusal or closure is not a hint. Expose `observed.waitForSubscriptions` through the kit and `yield* waitForSubscriptions` after the page has opened its subscriptions. It waits on response signals until every opening has answered, been refused or closed. Closing a client also closes its unanswered openings and leaves other clients' openings pending. It has no polling budget and resolves immediately when no opening is pending. It does not wait for future navigation to open subscriptions or for React to render.

A story calls `const hints = yield* watchHints()` before the write, then `yield* hints.next` to await its browser delivery. Each watcher buffers its own future deliveries until the calling Scope closes. The wait uses the transport's signal with no polling budget. A hint means the browser received it; wait on the application's query or screen signal separately before asserting its rendered result or request count. Give another page its own readout to keep its traffic separate.

### API by module

Import each module with the prefix `@shivaedev/test-story/`; there is no root entry.

| Module                                     | Exports                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server/storyKit.ts`                       | `storyKit`, `Trait`, `RunUntilOptions`, `Story`, `RunHooks`, `StoryKitDefinition`, `Told`, `StoryBody`, `StoryTest`, `StoryIt`, `StoryKit`                                                                                                                                                                                                                                          |
| `server/storyIt.ts`                        | `StoryCrypto`, the services every story provides                                                                                                                                                                                                                                                                                                                                    |
| `server/outcomeMatchers.ts`                | `lessThan(limit)`, `atMost(limit)`, `greaterThan(limit)`, `atLeast(limit)`, `NumericBound`                                                                                                                                                                                                                                                                                          |
| `server/outcomes.ts`                       | `outcomes(rows)`                                                                                                                                                                                                                                                                                                                                                                    |
| `server/lineSignals.ts`                    | `lineSignals(output)` with `lines` and `untilLine(matches, options)`                                                                                                                                                                                                                                                                                                                |
| `server/until.ts`                          | `until(stream, matches, options)`, `collectUntil(stream, matches, options)`, `UntilOptions`, `SignalNotReceived`                                                                                                                                                                                                                                                                    |
| `server/watchedClock.ts`                   | `watchedClock`, `WatchedClock`, `untilTimer(interval, options?)`, `passes(interval, then)`                                                                                                                                                                                                                                                                                          |
| `server/randomDraw.ts`                     | `randomDraw(draw)`                                                                                                                                                                                                                                                                                                                                                                  |
| `server/browserReads.ts`                   | `browserReads(options)`, `BrowserReadsOptions`, `BrowserRead`, `BrowserSubscription`                                                                                                                                                                                                                                                                                                |
| `server/domFetch.ts`                       | `domFetch(baseUrl, target?)`                                                                                                                                                                                                                                                                                                                                                        |
| `server/mountApp.ts`                       | `mountApp({ create, render })` acquires a fresh app and React root in Scope                                                                                                                                                                                                                                                                                                         |
| `server/domPage.ts`                        | `domPage(url)` with a scoped global fetch and a `pending` stream of same-origin requests                                                                                                                                                                                                                                                                                            |
| `server/adapters/seedCookies.ts`           | `seedCookies(cookies, target?)`, `DomCookie`                                                                                                                                                                                                                                                                                                                                        |
| `server/routeOutbound.ts`                  | `routeOutbound(routes, { passthrough? }?)`                                                                                                                                                                                                                                                                                                                                          |
| `server/screenDriver.ts`                   | `screenDriver(options)`, `ScreenDriverOptions`, `ScreenDriver`, `ScreenTarget`, `ScreenFieldTarget`, `ScreenRoleTarget`, `MissingScreenPending`, `MissingScreenSync`                                                                                                                                                                                                                |
| `server/adapters/memberScreens.ts`         | `memberScreens(options)`, `MemberScreen`                                                                                                                                                                                                                                                                                                                                            |
| `server/adapters/domNavigate.ts`           | `domNavigate(url?)`                                                                                                                                                                                                                                                                                                                                                                 |
| `server/genreTags.ts`                      | `genreTags(...kitNames)`, `GenreTag`                                                                                                                                                                                                                                                                                                                                                |
| `server/adapters/domEnvironment.config.ts` | Default Vitest environment preserving Node host globals and happy-dom document transport                                                                                                                                                                                                                                                                                            |
| `server/fakeHttpService.ts`                | `fakeHttpService(options)`, `FakeHttpRoute`, `FakeHttpRequest`, `FakeHttpRequestRecord` (`status`: number, `"pending"` or `"unanswered"`), `FakeHttpReply`, `FakeHttpReplySource` (fixed or request/time function), `FakeHttpFault`, `FakeHttpHold`, `FakeHttpHoldOptions` (`params`, `once`), `FakeHttpScope`, `FakeHttpScriptOptions`, `FakeHttpScript`, `FakeHttpServiceOptions` |
| `server/httpVisitor.ts`                    | `httpVisitor(upstream, options?)` with `request`, `cookies()`, `seedCookies(cookies)`, `protocol`, `rpc(group)` and `follow(upstream)`, `HttpVisitorOptions`, `VisitorRequest`                                                                                                                                                                                                      |
| `server/forwardingProxy.ts`                | `forwardingProxy(upstream, options?)`, `ForwardingProxyOptions`                                                                                                                                                                                                                                                                                                                     |
| `server/otlpReceiver.ts`                   | `otlpReceiver(options?)`, `OtlpSpan`, `OtlpExport`, `OtlpReceiverOptions`, `OtlpTracerOptions`                                                                                                                                                                                                                                                                                      |
| `server/rpcSocketHost.ts`                  | `rpcSocketHost(group, handlers)`                                                                                                                                                                                                                                                                                                                                                    |
| `server/isolatedGit.ts`                    | `isolatedGit(cwd, args, handed?)`, `isolatedGitCommand(command, handed?)`, `isolatedGitEnvironment(handed?)`                                                                                                                                                                                                                                                                        |

### Install and limits

```sh
pnpm add --save-dev @shivaedev/test-story @effect/platform-node @effect/vitest effect vitest
```

`@effect/platform-node`, `@effect/vitest`, `effect` and `vitest` are peers, so the application's own versions run the stories. The Node adapter supplies the stories' crypto services.

Test-story is an application's one test dependency: it brings [`@shivaedev/test`](https://github.com/ShivaeDev/platform/tree/main/packages/test#readme) and [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme), which an application on `@shivaedev/platform` imports by their own names without listing them. `@effect/sql-pg` is an optional peer for `test-sql`'s PostgreSQL helpers; install it when the stories use them. A library that tests with test-story still declares `test` or `test-sql` directly when it imports them.

- The package runs inside Vitest. The story reaches the failure by rewriting the first error's message in Vitest's `onTestFailed` hook.
- Engine creation failures name the kit and the create phase and include a rerun command. Layer acquisition failures precede the story and carry no story appendix. A printed rerun command still needs a Vitest configuration that collects its file.
- A kit's `it` is created when the kit is defined, so a kit lives in a module that only Vitest test files import.
- Without `inspect`, the failure prints a summary with depth 2, at most 10 array entries and 200 characters per string, capped at 2,000 characters plus an ellipsis. Custom inspectors and getters are not invoked. The report suggests adding `inspect` for the state needed to diagnose the failure. Composed kits summarize features without an inspect hook too.
- `inspect` runs when the story fails, before its Scope closes. If only cleanup fails, it runs after cleanup with the kit's services. Plain functions, generators and functions returning an Effect are supported.
- The spec line under the `✗` is found by matching the spec's path in the failure's stack, or else in the call site of the last line the story told or the last `runUntil`. A failure raised inside an Effect that the spec does not call directly may have none.
- The package is built for ShivaeDev applications and may change without a deprecation period.
