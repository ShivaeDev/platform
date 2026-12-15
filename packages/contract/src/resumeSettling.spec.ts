import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { reflectionStory, watching } from "#test/reflectionStory.ts";

reflectionStory.it(
	"after a resume the client settles only once the reopened query's answer is on the screen",
	[watching()],
	function* ({ activity, changesUnannounced, holdReads, releaseReads, resumes, settles, shown, untilReadBegins }) {
		changesUnannounced("Second");
		yield* holdReads();
		expect(yield* activity()).toBe("settled");

		resumes();

		expect(yield* activity()).toBe("pending");
		yield* untilReadBegins();
		yield* outcomes([
			["activity", () => activity(), "pending"],
			["shown", () => shown(), "First"],
		]);

		yield* releaseReads();
		yield* settles();

		expect(yield* shown()).toBe("Second");
	},
);

reflectionStory.it(
	"a resume while the host cannot be reached settles with the value the screen already shows",
	[watching()],
	function* ({ closeHost, resumes, settles, shown }) {
		yield* closeHost();

		resumes();
		yield* settles();

		expect(yield* shown()).toBe("First");
	},
);

reflectionStory.it(
	"the client settles only once the host has ended the catch-up that reflected its command",
	[],
	function* ({
		activity,
		beginWrite,
		finished,
		holdCatchUps,
		holdWrites,
		openView,
		releaseCatchUps,
		releaseWrites,
		settles,
		untilCatchUpConfirmed,
		untilReadBegins,
		untilWriteArrives,
	}) {
		yield* holdCatchUps();
		yield* holdWrites();
		yield* beginWrite("Second");
		yield* untilWriteArrives();
		openView();
		yield* untilReadBegins();
		yield* releaseWrites();
		yield* untilCatchUpConfirmed();

		yield* outcomes([
			["command", () => finished(), "reflected"],
			["activity", () => activity(), "pending"],
		]);

		yield* releaseCatchUps();
		yield* settles();

		expect(yield* activity()).toBe("settled");
	},
);
