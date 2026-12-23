import { createServer } from "node:http";
import { inspect } from "node:util";
import { Effect } from "effect";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { close, start } from "#test/app-host/lifecycle.ts";
import { databaseOf } from "#test/app-host/state.ts";
import { settingsFor } from "#test/notes-app/settingsFor.ts";
import { stagedHost } from "#test/notes-app/stagedHost.ts";
import { startupOf } from "#test/notes-app/startupOf.ts";
import type { NotesApp } from "#test/notes-app/story.ts";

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
				const { port } = new URL(yield* Effect.orDie(Effect.scoped(loopbackServer(createServer()))));
				host.env = { ...settingsFor(databaseOf(host)), "PORT": port, "WORKSPACE": workspace };
				host.expectBootFailure = workspace === "" || migration === "missing";
				host.bootFailure = undefined;
				host.build = stagedHost(app, migration);
				yield* start(host);
				return startupOf(host);
			});
		},
	};
}
