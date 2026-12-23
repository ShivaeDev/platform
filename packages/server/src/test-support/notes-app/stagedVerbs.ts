import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { inspect } from "node:util";
import { Effect } from "effect";
import { close, start } from "#test/app-host/lifecycle.ts";
import { databaseOf } from "#test/app-host/state.ts";
import { settingsFor } from "#test/notes-app/settingsFor.ts";
import { stagedHost } from "#test/notes-app/stagedHost.ts";
import { startupOf } from "#test/notes-app/startupOf.ts";
import type { NotesApp } from "#test/notes-app/story.ts";

// Node announces every server that starts to listen, so the ledger learns when the host opens a port that nobody knows beforehand.
const LISTENS = "tracing:net.server.listen:asyncEnd";

function notesWhenItListens(ledger: string[]) {
	function note() {
		ledger.push("port opened");
	}
	return Effect.acquireRelease(
		Effect.sync(() => subscribe(LISTENS, note)),
		() => Effect.sync(() => unsubscribe(LISTENS, note)),
	);
}

export function stagedVerbs(app: NotesApp, tell: (line: string) => void) {
	const host = app.second;
	return {
		stagedAnswers: () => Effect.promise(() => fetch(`${host.url}/about`).then((response) => response.text())),
		stagedCloses: () => {
			tell("the second host closes");
			return close(host);
		},
		stagedLog: (message: string) =>
			Effect.sync(() => {
				const entry = host.logs.logs.find((log) => inspect(log.message).includes(message));
				return { annotations: entry?.annotations, secrets: inspect(host.logs.logs, { depth: 20 }).match(/hidden-[a-z]+/gu) ?? [] };
			}),
		stagedStarts: (workspace: string, migration: "applied" | "missing" = "applied") => {
			tell(`a second host starts with the workspace "${workspace}" and a migration that is ${migration}`);
			return Effect.gen(function* () {
				yield* notesWhenItListens(app.ledger);
				host.env = { ...settingsFor(databaseOf(host)), "WORKSPACE": workspace };
				host.expectBootFailure = workspace === "" || migration === "missing";
				host.bootFailure = undefined;
				host.build = stagedHost(app, migration);
				yield* start(host);
				return startupOf(host);
			}).pipe(Effect.scoped);
		},
	};
}
