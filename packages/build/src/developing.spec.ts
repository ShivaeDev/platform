import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { developmentApp } from "#test/developmentApp.ts";
import { DEVELOPMENT_FILES, LIST, LISTED } from "#test/developmentFiles.ts";

const HOST = { client: "without starred", database: "prepared: 0001_notes.ts", greeting: "hello", label: "application" };
const FAILED = 1;
const KEEPS_FIRST_VERSION =
	"changed after it was applied, and the database keeps its first version. Write the change as a new migration, or stop pnpm dev and run pnpm db:setup --fresh, which deletes the data in your local database.";
const MIGRATIONS = "src/modules/notes/server/migrations";

developmentApp.it(
	"the development runner prepares the database, migrates it and starts the server and the worker, whose restarts find their compiled code, a page opened before the server listens waits for it, and Ctrl-C ends them and Vite",
	[],
	function* ({ compiledCodeFolders, developerStops, devServerAnswers, hostStarts, opensPage, runningHosts, start }) {
		yield* start({ worker: true });
		expect(yield* opensPage()).toStrictEqual({ serverListens: true });

		yield* outcomes([
			["one host", () => hostStarts(), HOST],
			["the other host", () => hostStarts(), HOST],
			["running", () => runningHosts(), ["server", "worker"]],
			["compiled code", () => compiledCodeFolders(), ["server: node-compile-cache", "worker: node-compile-cache"]],
			["Vite answers", () => devServerAnswers(), true],
		]);

		yield* developerStops();
		yield* outcomes([
			["running", () => runningHosts(), []],
			["Vite answers", () => devServerAnswers(), false],
		]);
	},
);

developmentApp.it(
	"an operation and a migration saved together bring the server onto the migrated database and the new client, a migration that fails keeps it running until its repair, and only one saved again after it was applied says that the database keeps its first version",
	[],
	function* ({ hostStarts, runningHosts, saves, serverStarts, start, trustedProxies, untilHostStarts, untilPrinted, warnings }) {
		yield* start({ worker: false });
		yield* hostStarts();
		expect(yield* trustedProxies()).toStrictEqual(["server: none"]);

		yield* saves({
			[LIST]: LISTED.replace("readonly createdAt: Date;", "readonly createdAt: Date;\n\treadonly starred?: boolean;"),
			[`${MIGRATIONS}/0002_starred.ts`]: "export default undefined;\n",
		});
		const migrated = { ...HOST, client: "with starred", database: "prepared: 0001_notes.ts,0002_starred.ts" };
		// Files saved together can reach the runner one by one, and then the server restarts for each.
		yield* untilHostStarts(migrated);
		const starts = yield* serverStarts();

		yield* saves({ [`${MIGRATIONS}/0003_colour.ts`]: "broken\n" });
		yield* untilPrinted("The migration 0003_colour.ts is broken");
		yield* untilPrinted("src/server/main.ts migrate failed, so the app was not restarted");
		yield* outcomes([
			["running", () => runningHosts(), ["server"]],
			["starts", () => serverStarts(), starts],
		]);

		yield* saves({ [`${MIGRATIONS}/0003_colour.ts`]: "export default undefined;\n" });
		yield* outcomes([
			["the server", () => hostStarts(), { ...migrated, database: "prepared: 0001_notes.ts,0002_starred.ts,0003_colour.ts" }],
			["starts", () => serverStarts(), starts + 1],
			["warnings", () => warnings(), []],
		]);

		yield* saves({ [`${MIGRATIONS}/0003_colour.ts`]: "export default null;\n" });
		yield* hostStarts();
		yield* saves({ [`${MIGRATIONS}/0001_notes.ts`]: "export default null;\n" });
		yield* hostStarts();
		expect(yield* warnings()).toStrictEqual([
			`${MIGRATIONS}/0003_colour.ts ${KEEPS_FIRST_VERSION}`,
			`${MIGRATIONS}/0001_notes.ts ${KEEPS_FIRST_VERSION}`,
		]);
	},
);

developmentApp.it(
	"with a PUBLIC_URL in .env.local that names an address in the network, the app trusts Vite as its proxy, so that a phone can call it",
	[],
	function* ({ hostStarts, start, trustedProxies }) {
		yield* start({ publicUrl: "http://192.0.2.20:5173", worker: false });
		yield* hostStarts();

		expect(yield* trustedProxies()).toStrictEqual(["server: 127.0.0.1"]);
	},
);

developmentApp.it(
	"what an open page asks for while the server restarts waits for the new one",
	[],
	function* ({ callsTheApp, connects, hostStarts, saves, start }) {
		yield* start({ worker: false });
		yield* hostStarts();
		expect(yield* callsTheApp()).toBe("hello");

		yield* saves({ "src/server/greeting.ts": 'export const greeting = "good morning";\n' });
		yield* hostStarts();
		yield* outcomes([
			["its connection", () => connects(), true],
			["its call", () => callsTheApp(), "good morning"],
		]);
	},
);

developmentApp.it(
	"a server that ends on a mistake starts again with the save that repairs it, and not when the output goes to a log in the app's folder",
	[],
	function* ({ endsAgain, hostStarts, saves, start, untilPrinted }) {
		yield* start({ worker: false });
		yield* hostStarts();

		yield* saves({ "src/server/greeting.ts": "export const greeting = ;\n" });
		yield* untilPrinted("src/server/main.ts start ended with exit code 1");
		yield* saves({ "dev.log": "src/server/main.ts start ended with exit code 1\n" });
		expect(yield* endsAgain()).toBe(false);
		yield* saves({ "src/server/greeting.ts": 'export const greeting = "good morning";\n' });

		expect(yield* hostStarts()).toStrictEqual({ ...HOST, greeting: "good morning" });
	},
);

developmentApp.it("a development runner that is killed leaves no host behind", [], function* ({ everyHostEnds, hostStarts, runnerIsKilled, start }) {
	yield* start({ worker: true });
	yield* hostStarts();
	yield* hostStarts();

	yield* runnerIsKilled();
	expect(yield* everyHostEnds()).toBe(true);
});

developmentApp.it(
	"a dev server whose port is taken ends the development runner, and no host stays",
	[],
	function* ({ portIsTaken, runningHosts, untilPrinted }) {
		expect(yield* portIsTaken()).toBe(FAILED);
		yield* untilPrinted("is already in use by another program. To run this app beside it, set a PORT and a PUBLIC_URL of its own in .env.local.");
		expect(yield* runningHosts()).toStrictEqual([]);
	},
);

developmentApp.it(
	"a second development runner says which one holds its port and how to end it",
	[],
	function* ({ hostStarts, start, startsTwice, untilPrinted }) {
		yield* start({ worker: false });
		yield* hostStarts();

		expect(yield* startsTwice()).toBe(FAILED);
		yield* untilPrinted("is already in use by the pnpm dev in /");
	},
);

developmentApp.it(
	"a Vite configuration saved while an operation is still being generated restarts Vite and the server, which gets the new client",
	[],
	function* ({ devServerAnswers, hostStarts, saves, start, untilHostStarts, untilPrinted }) {
		yield* start({ worker: false });
		yield* hostStarts();

		yield* saves({
			"hold.txt": "",
			[LIST]: LISTED.replace("readonly createdAt: Date;", "readonly createdAt: Date;\n\treadonly starred?: boolean;"),
		});
		yield* untilPrinted("The round waits until its generator closes");
		yield* saves({ "vite.config.ts": `${DEVELOPMENT_FILES["vite.config.ts"]}\n` });

		yield* untilHostStarts({ ...HOST, client: "with starred" });
		expect(yield* devServerAnswers()).toBe(true);
	},
);
