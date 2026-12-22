import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { developmentApp } from "#test/developmentApp.ts";

developmentApp.it("the development runner starts the server and worker under the application condition", [], function* ({ appConditions, start }) {
	yield* start();

	expect(yield* appConditions()).toStrictEqual({ server: "application", worker: "application" });
});

developmentApp.it(
	"the server and the worker keep their compiled code in Node's folder for it, so a restart is faster",
	[],
	function* ({ compiledCodeFolders, start }) {
		yield* start();

		expect(yield* compiledCodeFolders()).toStrictEqual(["server: node-compile-cache", "worker: node-compile-cache"]);
	},
);

developmentApp.it("an application without a worker entry point runs only the server and Vite", [], function* ({ runnerChildren, start }) {
	yield* start({ worker: false });

	expect(yield* runnerChildren()).toStrictEqual(["server.mjs", "vite"]);
});

developmentApp.it(
	"when Vite exits with status 7, the development runner exits with 7 and leaves no app process running",
	[],
	function* ({ runningAppProcesses, start, viteExits }) {
		yield* start();
		expect(yield* runningAppProcesses()).toStrictEqual(["server", "vite", "worker"]);

		const exitCode = yield* viteExits();

		yield* outcomes([
			["runner exit code", () => Effect.succeed(exitCode), 7],
			["running app processes", () => runningAppProcesses(), []],
		]);
	},
);
