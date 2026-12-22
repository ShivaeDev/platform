import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { partWithPlugin, phoneProjects, synced } from "#test/phoneProjects.ts";

const HOST = "http://localhost:3000";
const PAGE = { hostname: "app.notes.example.com", logs: "none" };

phoneProjects.it(
	"a development build talks to the computer's host alone without encryption, says so and cannot be released, until sync without a host removes every trace of it",
	[partWithPlugin("push"), synced()],
	function* ({ android, androidRelease, configs, differences, ios, push, releaseRefusals, syncs, syncsFor, unencryptedHosts }) {
		expect(yield* syncsFor(HOST)).toStrictEqual([
			"android/: written",
			"ios/: written",
			expect.stringContaining(`the app talks to ${HOST}`),
			expect.stringMatching(/adb reverse tcp:3000 tcp:3000$/u),
		]);

		const refusal = expect.stringContaining(`generated for ${HOST} and is for development only. Run shivaedev-native sync without --host`);
		const answersAt = [`${HOST}/push/answer`];
		yield* outcomes([
			["Android", () => android(), { name: "Dev Notes" }],
			["iOS", () => ios(), { name: "Dev Notes" }],
			["pages", () => configs(), [PAGE, PAGE]],
			["answers to notifications", () => push(), { android: { answersAt }, ios: { answersAt } }],
			["without encryption", () => unencryptedHosts(), { "Android debug": ["localhost"], "Android release": [], "iOS": ["localhost"] }],
			["what a release says", () => releaseRefusals(), [refusal, refusal]],
			["Android release", () => androidRelease(), "left out"],
		]);

		yield* syncs();

		yield* outcomes([
			["changed files", () => differences(), []],
			["what a release says", () => releaseRefusals(), []],
			["Android release", () => androidRelease(), "possible"],
			["without encryption", () => unencryptedHosts(), { "Android debug": [], "Android release": [], "iOS": [] }],
		]);
	},
);

for (const host of ["https://notes.example.com", "http://192.168.1.20:3000", "localhost:3000"]) {
	phoneProjects.it(`sync makes no development build for ${host}, and writes nothing`, [], function* ({ differences, remembers, syncsFor }) {
		yield* remembers();

		yield* outcomes([
			["sync", () => syncsFor(host), expect.stringContaining("the address of a server on this computer with its port")],
			["changed files", () => differences(), []],
		]);
	});
}
