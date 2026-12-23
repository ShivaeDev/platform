import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { developmentApp } from "#test/developmentApp.ts";

developmentApp.it(
	"the development runner starts the server and the worker under the application condition, and a restart finds their compiled code in Node's folder for it",
	[],
	function* ({ appConditions, compiledCodeFolders, start }) {
		yield* start();

		yield* outcomes([
			["conditions", () => appConditions(), { server: "application", worker: "application" }],
			["compiled code", () => compiledCodeFolders(), ["server: node-compile-cache", "worker: node-compile-cache"]],
		]);
	},
);

developmentApp.it(
	"an application without a worker entry point runs only the server and Vite, and trusts no proxy",
	[],
	function* ({ runnerChildren, start, trustedProxy }) {
		yield* start({ worker: false });

		yield* outcomes([
			["processes", () => runnerChildren(), ["server.mjs", "vite"]],
			["trusted proxy", () => trustedProxy(), "none"],
		]);
	},
);

developmentApp.it(
	"with a PUBLIC_URL in the network the app trusts Vite as its proxy, so that a phone can call it",
	[],
	function* ({ start, trustedProxy }) {
		yield* start({ publicUrl: "http://192.0.2.20:5173" });

		expect(yield* trustedProxy()).toBe("127.0.0.1");
	},
);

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
