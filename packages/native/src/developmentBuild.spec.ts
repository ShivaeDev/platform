import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { phoneProjects, synced } from "#test/phoneProjects.ts";

const HOST = "http://localhost:3000";
const PAGE = { hostname: "app.notes.example.com", logs: "none" };

phoneProjects.it(
	"a development build says so in its name and in the output, keeps the page's origin, and reaches only localhost without encryption",
	[],
	function* ({ android, configs, ios, syncsFor, unencryptedHosts }) {
		expect(yield* syncsFor(HOST)).toStrictEqual([
			"android/: written",
			"ios/: written",
			expect.stringContaining(`the app talks to ${HOST}`),
			expect.stringMatching(/adb reverse tcp:3000 tcp:3000$/u),
		]);

		yield* outcomes([
			["Android", () => android(), { name: "Dev Notes" }],
			["iOS", () => ios(), { name: "Dev Notes" }],
			["pages", () => configs(), [PAGE, PAGE]],
			["without encryption", () => unencryptedHosts(), { "Android debug": ["localhost"], "Android release": [], "iOS": ["localhost"] }],
		]);
	},
);

phoneProjects.it(
	"neither project of a development build can be released, and both say what to do",
	[],
	function* ({ androidRelease, releaseRefusals, syncsFor }) {
		yield* syncsFor(HOST);

		const refusal = expect.stringContaining(`generated for ${HOST} and is for development only. Run shivaedev-native sync without --host`);
		yield* outcomes([
			["refusals", () => releaseRefusals(), [refusal, refusal]],
			["Android release", () => androidRelease(), "left out"],
		]);
	},
);

phoneProjects.it(
	"sync without a host returns to the declared origin and leaves no trace of the development build",
	[synced()],
	function* ({ androidRelease, differences, releaseRefusals, syncs, syncsFor, unencryptedHosts }) {
		yield* syncsFor(HOST);
		expect(yield* differences()).toContain("dist-native/page/index.html");

		yield* syncs();

		yield* outcomes([
			["changed files", () => differences(), []],
			["release refusals", () => releaseRefusals(), []],
			["Android release", () => androidRelease(), "possible"],
			["without encryption", () => unencryptedHosts(), { "Android debug": [], "Android release": [], "iOS": [] }],
		]);
	},
);

for (const host of [
	"https://notes.example.com",
	"http://192.168.1.20:3000",
	"http://localhost.example.com:3000",
	"http://localhost:3000/notes",
	"http://localhost:0",
	"localhost:3000",
]) {
	phoneProjects.it(`sync makes no development build for ${host}, and writes nothing`, [], function* ({ differences, remembers, syncsFor }) {
		yield* remembers();

		yield* outcomes([
			["sync", () => syncsFor(host), expect.stringContaining("the address of a server on this computer with its port")],
			["changed files", () => differences(), []],
		]);
	});
}
