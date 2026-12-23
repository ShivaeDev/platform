import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ambientCode } from "#test/ambientCode.ts";
import { biomeStory, presetInstalled, repositoryHas } from "#test/biomeStory.ts";

biomeStory.it(
	"clocks, randomness, timers and process state are refused in core code, which takes them from Effect services, and accepted where a program starts, while the time, randomness, the console and process.env are refused everywhere",
	[presetInstalled(), repositoryHas(...ambientCode.map(([file]) => file))],
	function* ({ checks, linesOf }) {
		yield* checks();

		yield* outcomes(ambientCode.map(([{ path }, lines]) => [path, () => linesOf("plugin", path), lines] as const));
	},
);
