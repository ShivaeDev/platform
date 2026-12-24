import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { visitor } from "#test/visitor.ts";

visitor.it(
	"the landing page reads from top to bottom on a phone, and on a computer the picture stands beside the words",
	[],
	function* ({ opens, picturePlace }) {
		yield* opens("phone");
		yield* outcomes([["picture on a phone", () => picturePlace(), "below the title"]]);

		yield* opens("computer");
		yield* outcomes([["picture on a computer", () => picturePlace(), "beside the words"]]);
	},
);

visitor.it(
	"a scene plays when the visitor reaches it, and without JavaScript it shows the finished picture",
	[],
	function* ({ opens, reaches, scenes }) {
		yield* opens("phone without JavaScript");
		yield* outcomes([["without JavaScript", () => scenes(), ["still", "still"]]]);

		yield* opens("phone");
		yield* outcomes([["on opening", () => scenes(), ["waiting", "waiting"]]]);

		yield* reaches("Write.");
		yield* outcomes([["at the first scene", () => scenes(), ["playing", "waiting"]]]);

		yield* reaches("Share.");
		yield* outcomes([["at the second scene", () => scenes(), ["playing", "playing"]]]);
	},
);
