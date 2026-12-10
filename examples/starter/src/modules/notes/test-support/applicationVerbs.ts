import { ConfigProvider, type Duration, Effect, Exit, Fiber, Layer, Predicate, Scope } from "effect";
import * as Cookies from "effect/http/Cookies";
import * as HttpStatus from "effect/http/HttpStatus";
import * as TestClock from "effect/testing/TestClock";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { signInAgain, storyAuth } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { sessionCookie } from "@shivaedev/test-kits/identity/sessionCookie.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { passes } from "@shivaedev/test-story/server/watchedClock.ts";
import { makeAuth } from "#client/adapters/auth.ts";
import type { Note } from "#modules/notes/model.ts";
import { CountWords } from "#modules/notes/server/jobs.ts";
import type { Account, Engine } from "#modules/notes/test-support/Engine.ts";
import { changeHints, noteChangesSubscription, watchedList, watchedNote } from "#modules/notes/test-support/live.ts";
import { foreignOriginRequest, notesRequests, signOutOver } from "#modules/notes/test-support/requests.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { applicationWorker } from "#server/applicationWorker.ts";
import { authPost, credentials } from "#test-support/authHttp.ts";
import { testPoolSizes } from "#test-support/poolSizes.ts";

export function runningHost(engine: Engine) {
	if (engine.host === undefined) {
		throw new Error("The app host has not started");
	}
	return engine.host;
}

function account(engine: Engine, name: string): Account {
	const found = engine.accounts.get(name);
	if (found === undefined) {
		throw new Error(`${name} has no account; give the story signedIn("${name}")`);
	}
	return found;
}

function liveAddress(engine: Engine) {
	if (engine.live === undefined) {
		throw new Error("The app host has not started");
	}
	return engine.live;
}

function sessionCookieWords(cookies: readonly string[]) {
	const session = sessionCookie(Object.values(Cookies.fromSetCookie(cookies).cookies));
	if (session === undefined) {
		return "without a session cookie";
	}
	return session.name.startsWith("__Secure-") && session.options?.secure === true ? "with a secure session cookie" : "with a plain session cookie";
}

function signedUpUserId(body: string) {
	const parsed: unknown = JSON.parse(body);
	return Predicate.hasProperty(parsed, "user") && Predicate.hasProperty(parsed.user, "id") && typeof parsed.user.id === "string"
		? parsed.user.id
		: "";
}

export function applicationVerbs(engine: Engine, story: { tell: (line: string) => void }) {
	engine.tell = story.tell;
	engine.sourceApi.narrate(story.tell);
	const renewSession = Effect.fn("AppStory.renewSession")(function* (name: string) {
		const host = runningHost(engine);
		const auth = yield* storyAuth(AppAuth, host);
		const { headers } = yield* signInAgain(auth, account(engine, name).userId);
		const cookie = headers.get("cookie") ?? "";
		engine.accounts.set(name, { ...account(engine, name), cookie, notes: yield* notesRequests(host, name, cookie, story.tell) });
	});
	const startWorker = Effect.fn("AppStory.startWorker")(function* () {
		const database = yield* PostgresTestDatabase;
		const jobs = makePgBossTesting();
		const worker = applicationWorker({
			databaseUrl: database.url,
			poolSizes: testPoolSizes,
			replacements: Layer.succeed(JobsClientFactory, jobs.clientFactory),
		});
		const env = engine.traces === undefined ? {} : { "OTEL_EXPORTER_OTLP_ENDPOINT": engine.traces.url };
		const scope = yield* Scope.fork(yield* Scope.Scope);
		const context = yield* Layer.buildWithScope(worker.pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env })))), scope);
		engine.worker = { context, jobs, stop: Scope.close(scope, Exit.void) };
		return engine.worker;
	});
	function runningWorker() {
		if (engine.worker === undefined) {
			throw new Error("The word-count worker has not started; call workerStarts() first");
		}
		return engine.worker;
	}
	function traces() {
		if (engine.traces === undefined) {
			throw new Error("The worker exports no traces; give the story workerExportsTraces()");
		}
		return engine.traces;
	}
	return {
		authClientSession: (name: string) =>
			Effect.promise(async () => {
				story.tell(`${name}'s auth client reads her session from the app host`);
				const { baseUrl, origin } = runningHost(engine);
				const auth = makeAuth({ baseUrl, fetchOptions: { headers: { cookie: account(engine, name).cookie, origin } } });
				const { data } = await auth.client.getSession();
				if (data === null) {
					return "no session";
				}
				const owner = [...engine.accounts].find(([, { userId }]) => userId === data.user.id)?.[0] ?? "another account";
				return { account: owner, email: data.user.email };
			}),
		exportedSpans: (spanName: string) =>
			Effect.sync(() =>
				traces()
					.spans.filter((span) => span.name === spanName)
					.map((span) => (span.status.code === 2 ? "error" : "ok")),
			),
		exportedTraceMentions: (text: string) =>
			Effect.sync(() => (traces().requests.some(({ body }) => body.toString().includes(text)) ? `mentions ${text}` : `never mentions ${text}`)),
		foreignOriginCalls: (name: string) => {
			story.tell(`a page on a foreign origin calls protected RPC with ${name}'s cookie`);
			return foreignOriginRequest(runningHost(engine), account(engine, name).cookie);
		},
		listensForChangeHints: (name: string) => {
			story.tell(`${name}'s socket listens for change hints on her notes list`);
			return changeHints(liveAddress(engine), account(engine, name).cookie);
		},
		listensForChangesTo: (name: string, note: Pick<Note, "id" | "title">) => {
			story.tell(`${name}'s socket asks for change hints on ${JSON.stringify(note.title)}`);
			return noteChangesSubscription(liveAddress(engine), account(engine, name).cookie, note.id);
		},
		notesOf: (name: string) => account(engine, name).notes,
		queueRefusesNextWordCount: Effect.fn("AppStory.queueRefusesNextWordCount")(function* () {
			story.tell("the queue refuses the next word-count job");
			yield* runningHost(engine).jobsTesting.failNextSend(CountWords);
		}),
		signsInAgain: (name: string) => {
			story.tell(`${name} signs in again`);
			return renewSession(name);
		},
		signsOut: (name: string) => {
			story.tell(`${name} signs out`);
			return signOutOver(runningHost(engine), account(engine, name).cookie);
		},
		signsOutThroughAuthClient: (name: string) =>
			Effect.promise(async () => {
				story.tell(`${name} signs out through her auth client`);
				const { baseUrl, origin } = runningHost(engine);
				const auth = makeAuth({ baseUrl, fetchOptions: { headers: { cookie: account(engine, name).cookie, origin } } });
				const { error } = await auth.client.signOut();
				if (error !== null) {
					throw new Error(`Sign-out failed: ${error.message}`);
				}
			}),
		signsUp: Effect.fn("AppStory.signsUp")(function* (name: string) {
			story.tell(`${name} signs up with her email and password`);
			const host = runningHost(engine);
			const response = yield* authPost(host.baseUrl, "sign-up/email", credentials(name), "", host.origin);
			if (response.status !== HttpStatus.fromLiteral("OK")) {
				return `refused with HTTP ${response.status}`;
			}
			engine.accounts.set(name, {
				cookie: response.cookie,
				notes: yield* notesRequests(host, name, response.cookie, story.tell),
				userId: signedUpUserId(response.body),
			});
			return `signed up ${sessionCookieWords(response.cookies)}`;
		}),
		sourceRequests: () => engine.sourceApi.requests.map(({ method, path, status }) => ({ method, path, status })),
		// A budget's key names who spends it: the auth mount prefixes its own, and a module operation chooses its key.
		sourceTimeoutPasses: Effect.fn("AppStory.sourceTimeoutPasses")(function* <A, E>(request: Effect.Effect<A, E>) {
			const silence = engine.sourceSilence;
			if (silence === undefined) {
				return yield* Effect.die("Give the story sourceApiSilent() before the source timeout passes");
			}
			const pending = yield* Effect.forkScoped(request);
			yield* silence.waiting;
			story.tell("ten seconds pass without an answer from the source API");
			return yield* passes("10 seconds", Fiber.join(pending));
		}),
		spentBudgets: () =>
			Effect.sync(() => [...new Set(engine.spentBudgets.map((key) => (key.startsWith("identity:auth:") ? "auth mount" : key.split(":")[0])))]),
		timePasses: (duration: Duration.Input) => {
			story.tell(`${duration} pass`);
			return TestClock.adjust(duration);
		},
		visitorNotes: () => notesRequests(runningHost(engine), "a signed-out visitor", "", story.tell),
		watchesNote: (name: string, note: Pick<Note, "id" | "title">) => {
			story.tell(`${name} opens ${JSON.stringify(note.title)} on a live socket`);
			return watchedNote(liveAddress(engine), account(engine, name).cookie, note.id);
		},
		watchesNotes: (name: string) => {
			story.tell(`${name} opens her notes list on a live socket`);
			return watchedList(liveAddress(engine), account(engine, name).cookie);
		},
		workerCountsQueuedNotes: Effect.fn("AppStory.workerCountsQueuedNotes")(function* () {
			story.tell("the word-count worker starts and counts every queued note");
			const { jobs } = yield* startWorker();
			yield* jobs.runUntilIdle();
		}),
		workerFlushesTraces: () => {
			story.tell("the running word-count worker flushes its traces to the collector");
			return traces().flushHost.pipe(Effect.provideContext(runningWorker().context));
		},
		workerStarts: Effect.fn("AppStory.workerStarts")(function* () {
			story.tell("the word-count worker starts");
			yield* startWorker();
		}),
		workerStops: () => {
			story.tell("the word-count worker stops");
			return runningWorker().stop;
		},
	};
}
