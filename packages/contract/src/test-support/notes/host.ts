import { Effect, ErrorReporter, Layer, Option } from "effect";
import { CommandPublication } from "@shivaedev/changes/commandPublication.ts";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { bareHost } from "@shivaedev/server/test-support/bareHost.ts";
import { plainApp } from "@shivaedev/server/test-support/plainApp.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { storyMigration } from "@shivaedev/test-kits/host/storyMigration.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { Journal, journalHandlers } from "#test/journal/Journal.ts";
import { Backstage, held, startingCatchUp } from "#test/notes/Backstage.ts";
import { Board, boardHandlers } from "#test/notes/Board.ts";
import { forgottenPolicies } from "#test/notes/forgottenPolicies.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { NotesApp } from "#test/notes/story.ts";
import { MembershipRepository, migrations, NoteRepository } from "#test/notes/tables.ts";
import { Cabin, cabinHandlers } from "#test/trips/Cabin.ts";
import { TripRepository, Trips } from "#test/trips/Trips.ts";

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
const heldCatchUps = Layer.effect(
	CommandPublication,
	Effect.gen(function* () {
		const { publish } = yield* CommandPublication;
		const backstage = yield* Backstage;
		return {
			publish: (keys, sync) =>
				keys.length > 0
					? publish(keys, sync)
					: startingCatchUp.pipe(
							Effect.andThen(publish(keys, sync)),
							Effect.andThen(held("catchUps", "the end of a catch-up")),
							Effect.provideService(Backstage, backstage),
						),
		};
	}),
);

export const openHost = Effect.fnUntraced(function* ({ backstage, reports, signedIn, spans }: NotesApp) {
	const services = Layer.succeed(Backstage, backstage);
	const modules = appModules(
		[
			{
				migrations,
				module: Notes,
				services: Layer.mergeAll(heldCatchUps, NoteRepository.layer, MembershipRepository.layer).pipe(Layer.provideMerge(services)),
			},
			{ module: Trips, services: Layer.merge(services, TripRepository.layer) },
			{ group: Cabin.application, handlers: cabinHandlers, name: "cabin" },
			{ group: Board.application, handlers: boardHandlers, name: "board" },
			{ group: Journal, handlers: journalHandlers, name: "journal" },
		],
		{
			wording: { message: "The notes app broke.", unavailable: "The notes app is resting. Try again in a minute." },
		},
	);
	const reporter = ErrorReporter.layer([ErrorReporter.make(({ error }) => reports.push(error.message))]);
	const notes = { ...plainApp, modules };
	yield* storyMigration(notes, (yield* PostgresTestDatabase).url);
	return yield* startedHost(notes, Effect.succeed({ sessions: sessions(signedIn) })).pipe(Effect.provide([spans.layer, reporter]));
});

export type NotesHost = Effect.Success<ReturnType<typeof openHost>>;

export function hostOf({ host }: { readonly host?: NotesHost }) {
	if (host === undefined) {
		throw new Error("The host has not started");
	}
	return host;
}

export const startWithoutPolicies = Effect.scoped(Layer.build(bareHost({ config: { port: 0 }, ...forgottenPolicies })));
