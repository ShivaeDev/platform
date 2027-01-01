import { type Context, DateTime, type Duration, Effect, Layer, Ref } from "effect";
import { FetchHttpClient } from "effect/http";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator, SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { CalendarEvent } from "#CalendarEvent.ts";
import { Calendar } from "#server/calendar/service.ts";
import { calendarFile, type FiledEvent } from "#server/calendarFile.ts";
import { calendarMigration } from "#server/calendarMigration.ts";
import { fakeGoogleCalendar } from "#server/fakeGoogleCalendar.ts";
import type { TimeRange } from "#server/GoogleCalendar.ts";
import { googleCalendarLayer } from "#server/googleCalendarLayer.ts";
import { type CalendarApp, calendarApp } from "#test/calendarApp.ts";
import { fakeGoogle } from "#test/fakeGoogle.ts";

const PAGE = "/settings/calendar";

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

const postgres = makePostgresTestLayer({
	...clientOptions({ maxConnections: 4 }),
	migrations: { loader: Migrator.fromRecord({ "0001_calendar": calendarMigration }), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});

const CLIENT = { "GOOGLE_CALENDAR_CLIENT_ID": "client-id", "GOOGLE_CALENDAR_CLIENT_SECRET": "client-secret" };

interface CalendarEngine {
	app: Effect.Success<ReturnType<typeof calendarApp>> | undefined;
	environment: CalendarApp["environment"];
	readonly google: Effect.Success<ReturnType<typeof fakeGoogle>>;
	readonly logs: LogRecorder;
	provider: CalendarApp["google"];
	readonly sessions: CalendarApp["sessions"];
	readonly sql: CalendarApp["sql"];
	readonly standIn: ReturnType<typeof fakeGoogleCalendar>;
}

export const calendar = storyKit({
	around: (effect) => withIsolatedDatabase(effect, { template: "migrated" }),
	clock: DateTime.makeUnsafe("2026-03-02T08:00:00Z"),
	*create() {
		const engine: CalendarEngine = {
			app: undefined,
			environment: CLIENT,
			google: yield* fakeGoogle(),
			logs: yield* logRecorder,
			provider: googleCalendarLayer({ calendarName: "Notes" }).pipe(Layer.provide(FetchHttpClient.layer)),
			sessions: yield* Ref.make<readonly FiledEvent[]>([]),
			sql: yield* Effect.context<SqlClient.SqlClient | Reactivity.Reactivity>(),
			standIn: fakeGoogleCalendar(),
		};
		return engine;
	},
	inspect: ({ google, logs }) => ({ google: google.requests(), logs: logs.logs.map(({ message }) => message) }),
	layer: postgres,
	name: "a person's Google Calendar over PostgreSQL and HTTP",
	runIf: testDatabase,
	stages: ["settings"],
	verbs: (engine, story) => {
		const { google, sessions, sql, standIn } = engine;
		const running = Effect.suspend(() =>
			engine.app === undefined
				? Effect.tap(calendarApp({ environment: engine.environment, google: engine.provider, logs: engine.logs, sessions, sql }), (app) =>
						Effect.sync(() => {
							engine.app = app;
						}),
					)
				: Effect.succeed(engine.app),
		);
		type Services = Effect.Success<typeof running>["services"] extends Context.Context<infer TServices> ? TServices : never;
		const run = Effect.fnUntraced(function* <A, E>(job: Effect.Effect<A, E, Services>) {
			return yield* job.pipe(Effect.provideContext((yield* running).services));
		});
		function startConnecting(owner: string, returnTo = PAGE) {
			return run(Effect.flatMap(Calendar, (service) => service.connect(owner, returnTo)));
		}
		// The address the browser lands on when Google sends it to the callback route, or the text there when it goes nowhere.
		const land = Effect.fnUntraced(function* (path: string) {
			const { browser, origin } = yield* running;
			const response = yield* browser.request(path);
			const location = response.headers.get("location");
			return location === null ? `${response.status} ${yield* Effect.promise(() => response.text())}` : location.replace(origin, "");
		});
		const agreeAtGoogle = Effect.fnUntraced(function* (page: string, account: string, given?: Parameters<typeof google.agree>[2]) {
			const asked = new URL(page).searchParams;
			const answer = new URL(asked.get("redirect_uri") ?? "");
			answer.search = `${new URLSearchParams({ code: google.agree(account, page, given), state: asked.get("state") ?? "" })}`;
			return yield* land(`${answer.pathname}${answer.search}`);
		});
		function finish(owner: string, landedOn: string) {
			const answer = new URL(landedOn, "http://app").searchParams;
			const code = answer.get("code");
			return run(
				Effect.flatMap(Calendar, (service) => service.finish(owner, { state: answer.get("state") ?? "", ...(code === null ? {} : { code }) })),
			);
		}
		return {
			agreeAtGoogle: (page: string, account: string) => {
				story.tell(`${account} agrees on Google's page`);
				return agreeAtGoogle(page, account);
			},
			atGoogle: (account: string) => Effect.sync(() => google.calendars(account)),
			busy: (owner: string, range: TimeRange) => run(Effect.flatMap(Calendar, (service) => service.busy(owner, range))),
			busyAtGoogle: (account: string, busy: readonly { readonly end: string; readonly start: string }[]) =>
				Effect.sync(() => {
					google.account(account).busy = [...busy];
				}),
			connect: Effect.fnUntraced(function* (owner: string, account: string, given?: Parameters<typeof google.agree>[2]) {
				story.tell(`${owner} connects ${account}`);
				return yield* finish(owner, yield* agreeAtGoogle(yield* startConnecting(owner), account, given));
			}),
			connection: (owner: string) => run(Effect.flatMap(Calendar, (service) => service.connection(owner))),
			deleteCalendarAtGoogle: (account: string) => Effect.sync(() => google.account(account).calendars.clear()),
			disconnect: (owner: string) => {
				story.tell(`${owner} disconnects`);
				return run(Effect.flatMap(Calendar, (service) => service.disconnect(owner)));
			},
			finish,
			googleIsDown: () => google.isDown("token"),
			googleRefusesToRevoke: () => google.isDown("revoke"),
			googleRequests: () => Effect.sync(() => google.requests()),
			googleTokens: (account: string) => Effect.sync(() => [...google.account(account).tokens]),
			land,
			logged: () => Effect.sync(() => engine.logs.logs.map(({ message }) => (Array.isArray(message) ? message[0] : message))),
			mailedSessionsAre: (...events: readonly FiledEvent[]) => Ref.set(sessions, events),
			opens: Effect.fnUntraced(function* (link: string) {
				const { browser } = yield* running;
				const response = yield* browser.request(link);
				return { file: yield* Effect.promise(() => response.text()), headers: response.headers, status: response.status };
			}),
			ownedTables: () =>
				run(
					Effect.gen(function* () {
						const owned = yield* (yield* RepositoryModels).owned;
						return owned.map(({ owner, table }) => `${table}.${owner.column}`).sort();
					}),
				),
			put: (owner: string, event: CalendarEvent) => {
				story.tell(`the app puts "${event.title}" into ${owner}'s calendar`);
				return run(Effect.flatMap(Calendar, (service) => service.put(owner, event)));
			},
			refusal: (...events: readonly FiledEvent[]) =>
				run(calendarFile(events)).pipe(
					Effect.as("accepted"),
					Effect.catchDefect((defect) => Effect.succeed(String(defect))),
				),
			remove: (owner: string, eventId: string) => {
				story.tell(`the app takes ${eventId} out of ${owner}'s calendar`);
				return run(Effect.flatMap(Calendar, (service) => service.remove(owner, eventId)));
			},
			returnTo: (owner: string, address: string) =>
				startConnecting(owner, address).pipe(
					Effect.as("accepted"),
					Effect.catchDefect(() => Effect.succeed("refused")),
				),
			run,
			standIn,
			startConnecting,
			storedText: () =>
				Effect.gen(function* () {
					const raw = (yield* SqlClient.SqlClient).withoutTransforms();
					return JSON.stringify(yield* raw`select encode(refresh_token, 'escape') as token, c.* from calendar_connections c`);
				}).pipe(Effect.provideContext(sql)),
			takeAccessAwayAtGoogle: (account: string) => {
				story.tell(`${account} removes the app at Google`);
				return Effect.sync(() => google.account(account).tokens.clear());
			},
			timePasses: (duration: Duration.Input) => TestClock.adjust(duration),
		};
	},
});

export const withoutGoogle = calendar.trait("settings", "the app has no Google client", (engine) => {
	engine.environment = {};
});

export const withStandIn = calendar.trait("settings", "the app's stories use the stand-in for Google", (engine) => {
	engine.provider = engine.standIn.layer;
});
