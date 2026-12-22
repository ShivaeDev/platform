import { outcomes } from "#server/outcomes.ts";
import { textScreen } from "#test/textScreen.ts";

textScreen.it(
	"reads text as it shows on the screen: a block starts a line, inline text stays joined and hidden text is left out",
	[],
	function* ({ text }) {
		yield* outcomes([
			["a card", () => text("article"), "Today's news\nRead the latest stories.\nRead more"],
			["an inline sentence", () => text("#inline"), "Read today's news!"],
			["a block between text", () => text("#surrounded"), "Before\nInside\nAfter"],
			["blocks and inline text by their CSS display", () => text("#styled"), "First\nSecond\nJoinedTogether"],
			["a line break", () => text("#broken"), "First\nSecond"],
			["a hidden block", () => text("#hidden"), "Readmore"],
			["blocks that already end in a space", () => text("#spaced"), "First Second"],
		]);
	},
);
