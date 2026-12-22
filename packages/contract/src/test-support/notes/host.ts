import { Context, Effect, Layer, Option } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost as databaseHost } from "@shivaedev/server/appDatabase.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { Board, boardHandlers } from "#test/notes/Board.ts";
import { type Directory, rosterOf } from "#test/notes/directory.ts";
import { forgottenPolicies } from "#test/notes/forgottenPolicies.ts";
import { migrations, Notes, ReadNotes } from "#test/notes/Notes.ts";
import { Roster } from "#test/notes/Roster.ts";

// The cookie names the person. It counts from the moment they have signed in.
function sessions(signedIn: ReadonlySet<string>): SessionPolicy["Service"] {
	return {
		origin: () => true,
		provider: {
			get: ({ cookie }) =>
				Effect.sync(() => {
					const id = cookie?.replace("person=", "");
					return id !== undefined && signedIn.has(id)
						? Option.some({ user: { email: `${id}@notes.example`, emailVerified: true, id, name: id, role: "user" } })
						: Option.none();
				}),
		},
	};
}

export const openHost = Effect.fnUntraced(function* (app: { directory: Directory; readNotes: string[]; signedIn: ReadonlySet<string> }) {
	const database = yield* PostgresTestDatabase;
	const services = Layer.merge(Layer.succeed(Roster, rosterOf(app.directory)), Layer.succeed(ReadNotes, app.readNotes));
	const modules = yield* appModules(
		[
			{ migrations, module: Notes, services },
			{ group: Board.application, handlers: boardHandlers, name: "board" },
		],
		{
			wording: { message: "The notes app broke.", unavailable: "The notes app is resting. Try again in a minute." },
		},
	);
	const host = yield* Layer.build(
		databaseHost({
			...modules,
			config: { databaseUrl: database.url, port: 0 },
			postgresSettings: {},
			sessions: Layer.succeed(SessionPolicy, sessions(app.signedIn)),
		}),
	);
	const { address } = Context.get(host, HttpServer.HttpServer);
	return NetAddress.isInetAddress(address) ? `http://127.0.0.1:${address.port}` : yield* Effect.die("Expected a TCP listener");
});

export const startWithoutPolicies = Effect.scoped(Layer.build(appHost({ config: { port: 0 }, ...forgottenPolicies, policy: "loopback" })));
