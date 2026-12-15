import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, pageUpdates } from "#test/updates/story.tsx";

const FAR_FUTURE = `0.0.0+9999999999-${"f".repeat(64)}`;

pageUpdates.it(
	"a page that a script hands the plugin with a seal of its own is refused, and the host's update still arrives",
	[installed()],
	function* ({ offer, publishes, resumes, running, scriptInstalls }) {
		yield* publishes("the second page");

		expect(yield* scriptInstalls("the second page", { label: FAR_FUTURE, sealed: false })).toBe("refused");
		yield* resumes();

		yield* outcomes([
			["running", () => running(), "the installed page"],
			["offer", () => offer(), "The new version is ready"],
		]);
	},
);

pageUpdates.it(
	"an earlier page that a script starts under a later version runs as what it is, and the host's newer page still replaces it",
	[installed()],
	function* ({ closesAndReopens, offer, publishes, resumes, running, scriptInstalls }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();
		yield* publishes("the third page");
		yield* resumes();
		yield* closesAndReopens();

		const started = yield* scriptInstalls("the second page", { label: FAR_FUTURE, sealed: true });
		yield* outcomes([
			["script", () => Effect.succeed(started), "installed"],
			["running", () => running(), "the second page"],
		]);
		yield* resumes();
		expect(yield* offer()).toBe("The new version is ready");
		yield* closesAndReopens();

		expect(yield* running()).toBe("the third page");
	},
);

pageUpdates.it(
	"an earlier page that a script downloads under the version of the host's update does not take that update's place",
	[installed()],
	function* ({ closesAndReopens, offer, publishes, resumes, running, scriptInstalls }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();
		yield* publishes("the third page");

		const kept = yield* scriptInstalls("the second page", { label: { of: "the third page" }, sealed: true, starts: false });
		yield* resumes();
		yield* outcomes([
			["script", () => Effect.succeed(kept), "downloaded"],
			["offer", () => offer(), "The new version is ready"],
		]);
		yield* closesAndReopens();

		expect(yield* running()).toBe("the third page");
	},
);

pageUpdates.it(
	"an earlier page that a script downloads under a later version does not keep the waiting update from starting",
	[installed()],
	function* ({ closesAndReopens, publishes, resumes, running, scriptInstalls }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();
		yield* publishes("the third page");
		yield* resumes();

		expect(yield* scriptInstalls("the second page", { label: FAR_FUTURE, sealed: true, starts: false })).toBe("downloaded");
		yield* closesAndReopens();

		expect(yield* running()).toBe("the third page");
	},
);

pageUpdates.it(
	"a broken page that a script starts under the version of the host's update is rolled back, and the host's update still arrives",
	[installed()],
	function* ({ closesAndReopens, offer, publishes, resumes, running, scriptInstalls, tenSecondsPass }) {
		yield* publishes("a broken page", { blank: true });
		yield* publishes("the third page");
		const started = yield* scriptInstalls("a broken page", { label: { of: "the third page" }, sealed: true });
		const rolledBack = yield* tenSecondsPass();
		yield* outcomes([
			["script", () => Effect.succeed(started), "installed"],
			["rolled back", () => Effect.succeed(rolledBack), true],
		]);
		yield* resumes();
		expect(yield* offer()).toBe("The new version is ready");
		yield* closesAndReopens();

		expect(yield* running()).toBe("the third page");
	},
);
