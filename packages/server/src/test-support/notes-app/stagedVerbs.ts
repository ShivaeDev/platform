import { createServer } from "node:http";
import { inspect } from "node:util";
import { Effect } from "effect";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { close, start } from "#test/app-host/lifecycle.ts";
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
		stagedStarts: (workspace: string, migrates: "well" | "badly" = "well") => {
			tell(`a second host starts with the workspace "${workspace}" and a migration that ends ${migrates}`);
			return Effect.gen(function* () {
				host.config.port = Number(new URL(yield* Effect.orDie(Effect.scoped(loopbackServer(createServer())))).port);
				host.env = { "WORKSPACE": workspace };
				host.expectBootFailure = workspace === "" || migrates === "badly";
				host.bootFailure = undefined;
				host.build = stagedHost(app, migrates);
				yield* start(host);
				return startupOf(host);
			});
		},
	};
}
