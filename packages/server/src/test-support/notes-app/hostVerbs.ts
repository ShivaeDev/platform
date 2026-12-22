import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { close, start } from "#test/app-host/lifecycle.ts";
import { notesHost } from "#test/notes-app/host.ts";
import { releases } from "#test/notes-app/releases.ts";
import { startupOf } from "#test/notes-app/startupOf.ts";
import type { NotesApp } from "#test/notes-app/story.ts";

export function hostVerbs(app: NotesApp, tell: (line: string) => void) {
	return {
		databaseComesBack: () => {
			tell("the database can be reached and answers again");
			return Effect.sync(() => {
				app.first.proxy?.setResponsive(true);
				app.first.proxy?.setReachable(true);
			});
		},
		databaseGoesAway: () => {
			tell("the database can no longer be reached");
			return Effect.sync(() => app.first.proxy?.setReachable(false));
		},
		databaseGoesSilent: () => {
			tell("the database keeps its connections open and answers nothing");
			return Effect.sync(() => app.first.proxy?.setResponsive(false));
		},
		publicationErrors: () =>
			Effect.sync(() =>
				app.first.logs.logs
					.filter(({ level }) => level === "Error")
					.map(({ message }) => String(Array.isArray(message) ? message[0] : message))
					.filter((message) => message.startsWith("Committed command")),
			),
		releases: (release: keyof typeof releases) => {
			tell(`a second host starts with the ${release} release, which writes a note into alice's list while it migrates`);
			return Effect.suspend(() => {
				app.second.build = notesHost(app.modules, app.members, app.ledger, releases[release]);
				app.second.expectBootFailure = release === "broken";
				app.second.bootFailure = undefined;
				return start(app.second).pipe(Effect.andThen(Effect.sync(() => startupOf(app.second))));
			});
		},
		restarts: () => {
			tell("the host stops and a new one starts at the same address");
			return Effect.suspend(() => {
				const { port: _any, ...config } = app.first.config;
				app.first.config = config;
				app.first.env.PORT = new URL(app.first.url).port;
				return Effect.andThen(close(app.first), start(app.first));
			});
		},
		startup: () => Effect.sync(() => startupOf(app.first)),
		storedThemes: () =>
			SqlClient.SqlClient.use((sql) => sql<{ owner: string }>`select owner from themes order by owner`).pipe(
				Effect.map((rows) => rows.map(({ owner }) => owner)),
			),
	};
}
