import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { visitor } from "#test/visitor.ts";

visitor.it(
	"the landing page reads from top to bottom on a phone, and on a computer the picture stands beside the words and the points in one row",
	[],
	function* ({ opens, picturePlace, pointsPlace }) {
		yield* opens("/", "phone");
		yield* outcomes([
			["picture on a phone", () => picturePlace(), "below the title"],
			["points on a phone", () => pointsPlace(), "one list"],
		]);

		yield* opens("/", "computer");
		yield* outcomes([
			["picture on a computer", () => picturePlace(), "beside the words"],
			["points on a computer", () => pointsPlace(), "one row"],
		]);
	},
);

visitor.it(
	"a signed-in app fills a phone and a tablet and has the width of a phone on a computer, also after its window was small",
	[],
	function* ({ appArea, opens, resizesTo }) {
		yield* opens("/app", "phone");
		yield* outcomes([["phone", () => appArea(), { left: 0, width: 390 }]]);

		yield* opens("/app", "tablet");
		yield* outcomes([["tablet", () => appArea(), { left: 0, width: 1180 }]]);

		yield* opens("/app", "computer");
		yield* outcomes([["computer", () => appArea(), { left: 464, width: 512 }]]);

		yield* resizesTo(1000);
		yield* outcomes([["small window", () => appArea(), { left: 0, width: 1000 }]]);

		yield* resizesTo(1024);
		yield* outcomes([["wider window", () => appArea(), { left: 256, width: 512 }]]);
	},
);

visitor.it(
	"the wheel over the frame scrolls the app, and a click inside the frame reaches it",
	[],
	function* ({ clicks, openPath, opens, scrolled, turnsWheel }) {
		yield* opens("/app", "computer");
		yield* turnsWheel(100);
		yield* outcomes([["scrolled", () => scrolled(), 600]]);

		yield* clicks("New");
		yield* outcomes([["open page", () => openPath(), "/new"]]);
	},
);
