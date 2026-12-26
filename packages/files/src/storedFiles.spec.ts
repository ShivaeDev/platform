import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { files, secretOfAnotherBucket, withStandIn } from "#test/files.ts";

const MORNING = Uint8Array.from({ length: 50_000 }, (_, index) => index % 256);
const EVENING = Uint8Array.of(0, 255, 10, 13);

files.it(
	"the app reads back the bytes it stored last under a name, whatever characters the name has, and learns when there are none",
	[],
	function* ({ get, put }) {
		yield* put("saves/bob", MORNING);
		const morning = yield* get("saves/bob");
		yield* put("saves/bob", EVENING);
		yield* put("saves/Zoë's game (1)*!+50% ?#.bin", MORNING);

		yield* outcomes([
			["bob's morning", morning, MORNING],
			["bob's evening", () => get("saves/bob"), EVENING],
			["Zoë's game", () => get("saves/Zoë's game (1)*!+50% ?#.bin"), MORNING],
			["somebody without a file", () => get("saves/carol"), "no file saves/carol"],
		]);
	},
);

files.it("a bucket that refuses the app's secret never looks like a missing file", [secretOfAnotherBucket], function* ({ get, put }) {
	yield* outcomes([
		["store", () => put("saves/bob", EVENING), "status 403"],
		["read", () => get("saves/bob"), "status 403"],
	]);
});

files.it("the stand-in for an app's stories keeps and misses files as the bucket does", [withStandIn], function* ({ get, put }) {
	yield* put("saves/bob", EVENING);

	yield* outcomes([
		["bob", () => get("saves/bob"), EVENING],
		["somebody without a file", () => get("saves/carol"), "no file saves/carol"],
	]);
});
