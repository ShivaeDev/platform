import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, pageUpdates } from "#test/updates/story.tsx";

for (const system of ["Android", "iOS"] as const) {
	pageUpdates.it(
		`on ${system}, an update that draws nothing is rolled back, is not taken again, and the host's error log says so once`,
		[installed({ system })],
		function* ({ closesAndReopens, holds, offer, publishes, received, resumes, running, tenSecondsPass }) {
			yield* publishes("a broken page", { blank: true });
			yield* resumes();
			yield* closesAndReopens();
			expect(yield* running()).toBe("a broken page");

			yield* tenSecondsPass();
			const reports = yield* received();
			yield* resumes();
			yield* closesAndReopens();

			expect(reports).toStrictEqual([
				`The update built at 1970-01-01T00:02:00.000Z did not start and was rolled back (${system === "iOS" ? "ios" : "android"} build 3)`,
			]);
			yield* outcomes([
				["running", () => running(), "the installed page"],
				["offer", () => offer(), undefined],
				["holds", () => holds(), []],
				["error log", () => received(), reports],
			]);
		},
	);
}

pageUpdates.it(
	"an update that draws nothing in two starts gives way to the page before it at the third, without the phone's wait",
	[installed()],
	function* ({ closesAndReopens, holds, offer, publishes, received, resumes, running }) {
		yield* publishes("a broken page", { blank: true });
		yield* resumes();
		yield* closesAndReopens();
		yield* closesAndReopens();
		expect(yield* running()).toBe("a broken page");

		yield* closesAndReopens();

		expect(yield* received()).toStrictEqual([expect.stringContaining("did not start and was rolled back")]);
		yield* outcomes([
			["running", () => running(), "the installed page"],
			["offer", () => offer(), undefined],
			["holds", () => holds(), []],
		]);
		yield* closesAndReopens();
		expect(yield* running()).toBe("the installed page");
	},
);

pageUpdates.it(
	"an update that empties what it drew before a second has passed is rolled back",
	[installed()],
	function* ({ closesAndReopens, publishes, resumes, running, tenSecondsPass }) {
		yield* publishes("a flickering page", { flickers: true });
		yield* resumes();
		yield* closesAndReopens();
		expect(yield* running()).toBe("a flickering page");

		yield* tenSecondsPass();

		expect(yield* running()).toBe("the installed page");
	},
);

pageUpdates.it(
	"an update that works is not rolled back",
	[installed()],
	function* ({ closesAndReopens, publishes, resumes, running, tenSecondsPass }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* closesAndReopens();

		yield* tenSecondsPass();
		yield* closesAndReopens();
		yield* closesAndReopens();
		yield* closesAndReopens();

		expect(yield* running()).toBe("the second page");
	},
);

pageUpdates.it(
	"the page after a broken one is taken",
	[installed()],
	function* ({ closesAndReopens, publishes, received, resumes, running, tenSecondsPass }) {
		yield* publishes("a broken page", { blank: true });
		yield* resumes();
		yield* closesAndReopens();
		yield* tenSecondsPass();
		yield* received();

		yield* publishes("the mended page");
		yield* resumes();
		yield* closesAndReopens();

		expect(yield* running()).toBe("the mended page");
	},
);

pageUpdates.it(
	"a rollback that the host could not hear of is reported when the host takes reports again",
	[installed()],
	function* ({ closesAndReopens, hostTakesReports, publishes, received, resumes, tenSecondsPass }) {
		yield* publishes("a broken page", { blank: true });
		yield* resumes();
		yield* hostTakesReports(false);
		yield* closesAndReopens();
		yield* tenSecondsPass();
		yield* received();
		yield* hostTakesReports(true);

		yield* closesAndReopens();

		const reports = yield* received();
		expect(reports[1]).toContain("did not start and was rolled back");
		yield* closesAndReopens();
		expect(yield* received()).toStrictEqual(reports);
	},
);

pageUpdates.it(
	"a download that arrives damaged is reported, and the same update is taken at the next try",
	[installed()],
	function* ({ damagesDownloads, holds, offer, publishes, received, resumes }) {
		yield* publishes("the second page");
		yield* damagesDownloads(true);
		yield* resumes();
		expect(yield* offer()).toBeUndefined();
		const [report] = yield* received();
		expect(report).toMatch(/^The update did not arrive whole: .* \(android build 3\)$/u);

		yield* damagesDownloads(false);
		yield* resumes();

		yield* outcomes([
			["offer", () => offer(), "The new version is ready"],
			["holds", () => holds(), ["the second page, pending"]],
		]);
	},
);

pageUpdates.it(
	"an update that the host did not sign is refused and reported",
	[installed()],
	function* ({ holds, offer, publishes, received, resumes }) {
		yield* publishes("a stranger's page", { forged: "signed with another key" });

		yield* resumes();

		expect(yield* received()).toStrictEqual(["The host's update was refused: Could not verify the signature (android build 3)"]);
		yield* outcomes([
			["offer", () => offer(), undefined],
			["holds", () => holds(), []],
		]);
	},
);

pageUpdates.it(
	"updates that the host signed for another app, host or channel, or with a date two days ahead, are refused and reported",
	[installed()],
	function* ({ holds, offer, publishes, received, resumes }) {
		for (const forged of ["for another app", "for another host", "for another channel", "dated two days ahead"] as const) {
			yield* publishes(`a page ${forged}`, { forged });
			yield* resumes();
		}

		expect(yield* received()).toStrictEqual([
			expect.stringContaining("The aud claim failed"),
			expect.stringContaining("The iss claim failed"),
			expect.stringContaining('["channel"]'),
			expect.stringContaining("The host's update was refused"),
		]);
		yield* outcomes([
			["offer", () => offer(), undefined],
			["holds", () => holds(), []],
		]);
	},
);

pageUpdates.it(
	"a check without a connection keeps the update that is ready, and the next one works",
	[installed()],
	function* ({ goesOffline, offer, publishes, resumes }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* goesOffline(true);
		yield* resumes();
		expect(yield* offer()).toBe("The new version is ready");

		yield* goesOffline(false);
		yield* publishes("the third page");
		yield* resumes();

		expect(yield* offer()).toBe("The new version is ready");
	},
);

for (const broken of ["refuses", "silent"] as const) {
	pageUpdates.it(
		`an app whose updater ${broken === "silent" ? "stays silent" : "refuses every call"} opens and works without updates`,
		[installed({ broken })],
		function* ({ click, offer, publishes, resumes, typed, types }) {
			yield* publishes("the second page");
			yield* resumes();

			yield* types("Buy milk");
			expect(yield* typed()).toBe("Buy milk");
			yield* click("Save note");

			expect(yield* offer()).toBeUndefined();
		},
	);
}
