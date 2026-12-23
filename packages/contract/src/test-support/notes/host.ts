import { ConfigProvider, Context, Effect, ErrorReporter, Layer, Option, Redacted } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { CommandPublication } from "@shivaedev/changes/commandPublication.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { migrateApp } from "@shivaedev/server/migrateApp.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import type { LogRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { SpanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { Journal, journalHandlers } from "#test/journal/Journal.ts";
import { Board, boardHandlers } from "#test/notes/Board.ts";
import { type Directory, rosterOf } from "#test/notes/directory.ts";
import { forgottenPolicies } from "#test/notes/forgottenPolicies.ts";
import { Notes } from "#test/notes/Notes.ts";
import { catchingUp, Readings, startingCatchUp } from "#test/notes/Readings.ts";
import { Roster } from "#test/notes/Roster.ts";
import { migrations } from "#test/notes/tables.ts";
import { Cabin, cabinHandlers } from "#test/trips/Cabin.ts";
import { Trips } from "#test/trips/Trips.ts";
import { type TroubleState, troubleLayer } from "#test/trips/Trouble.ts";

// The cookie or the bearer token names the person. It counts from the moment they have signed in.
function sessions(signedIn: ReadonlySet<string>): SessionPolicy["Service"] {
	return {
		origin: () => true,
		provider: {
			get: ({ authorization, cookie }) =>
				Effect.sync(() => {
					const id = authorization?.replace(/^Bearer /u, "") ?? cookie?.replace("person=", "");
					return id !== undefined && signedIn.has(id)
						? Option.some({ user: { email: `${id}@notes.example`, emailVerified: true, id, name: id, role: "user" } })
						: Option.none();
				}),
		},
	};
}

// The word that a page has caught up is a publication without a change. It leaves unless the server breaks on it, and the end of the work for it can wait.
function heldCatchUps(readings: Readings["Service"]) {
	const starts = Effect.provideService(startingCatchUp, Readings, readings);
	const ends = Effect.provideService(catchingUp, Readings, readings);
	return Layer.effect(
		CommandPublication,
		Effect.map(CommandPublication, ({ publish, recover }) => ({
			publish: (keys, sync) => (keys.length === 0 ? starts.pipe(Effect.andThen(publish(keys, sync)), Effect.andThen(ends)) : publish(keys, sync)),
			recover,
		})),
	);
}

function reportsTo(reports: string[]) {
	return ErrorReporter.layer([
		ErrorReporter.make(({ error }) => {
			reports.push(error.message);
		}),
	]);
}

export const openHost = Effect.fnUntraced(function* (app: {
	directory: Directory;
	logs: LogRecorder;
	readings: Readings["Service"];
	reports: string[];
	signedIn: ReadonlySet<string>;
	spans: SpanRecorder;
	trouble: TroubleState;
}) {
	const database = yield* PostgresTestDatabase;
	const services = Layer.mergeAll(Layer.succeed(Roster, rosterOf(app.directory)), Layer.succeed(Readings, app.readings), heldCatchUps(app.readings));
	const modules = appModules(
		[
			{ migrations, module: Notes, services },
			{ module: Trips, services: troubleLayer(app.trouble) },
			{ group: Cabin.application, handlers: cabinHandlers, name: "cabin" },
			{ group: Board.application, handlers: boardHandlers, name: "board" },
			{ group: Journal, handlers: journalHandlers, name: "journal" },
		],
		{
			wording: { message: "The notes app broke.", unavailable: "The notes app is resting. Try again in a minute." },
		},
	);
	const notesApp = { database: {}, modules };
	const environment = ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(database.url), "PORT": "0" } });
	const host = yield* Effect.andThen(
		migrateApp(notesApp),
		Layer.build(webHost(notesApp, Effect.succeed({ sessions: Layer.succeed(SessionPolicy, sessions(app.signedIn)) }))),
	).pipe(Effect.provide(ConfigProvider.layer(environment)), Effect.provide(Layer.mergeAll(app.logs.layer, app.spans.layer, reportsTo(app.reports))));
	const { address } = Context.get(host, HttpServer.HttpServer);
	return NetAddress.isInetAddress(address) ? `http://127.0.0.1:${address.port}` : yield* Effect.die("Expected a TCP listener");
});

export const startWithoutPolicies = Effect.scoped(Layer.build(appHost({ config: { port: 0 }, ...forgottenPolicies, policy: "loopback" })));
