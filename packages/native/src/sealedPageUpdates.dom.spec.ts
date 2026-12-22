import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, pageUpdates } from "#test/updates/story.tsx";

pageUpdates.it(
	"a page that a script hands the plugin with a seal of its own is refused, and the host's update still arrives",
	[installed()],
	function* ({ offer, publishes, resumes, running, scriptInstalls }) {
		yield* publishes("the second page");

		expect(yield* scriptInstalls("the second page")).toBe("refused");
		yield* resumes();

		yield* outcomes([
			["running", () => running(), "the installed page"],
			["offer", () => offer(), "The new version is ready"],
		]);
	},
);
