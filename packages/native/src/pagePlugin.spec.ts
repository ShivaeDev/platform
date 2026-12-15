import { expect } from "vitest";
import { pageCallsPlugin } from "#test/pageColorClaims.ts";
import { phoneProjects } from "#test/phoneProjects.ts";

phoneProjects.it(
	"Android takes the page's color from the plugin the page calls, keeps the launch screen until then and the color after a change of the phone",
	[],
	function* ({ androidPageColor, syncs }) {
		yield* syncs("android");

		expect(yield* androidPageColor()).toStrictEqual({
			hears: yield* pageCallsPlugin,
			launchScreenWaits: "for the page's color, 3000 ms at most",
			paintsAgainAfterChange: true,
			paintsWhenTold: true,
		});
	},
);

phoneProjects.it(
	"Android watches every button that the tab bar builds and tells the plugin that the page calls of a tap on the selected one",
	[],
	function* ({ androidWatchesTabs, syncs }) {
		yield* syncs("android");

		expect(yield* androidWatchesTabs()).toStrictEqual({
			of: "every button the bar builds",
			on: yield* pageCallsPlugin,
			tells: "a tap on the selected tab",
		});
	},
);

phoneProjects.it(
	"an iPhone says the safe area of its window, without the tab bar, to the plugin that the page calls",
	[],
	function* ({ ios, syncs }) {
		yield* syncs("ios");

		expect(yield* ios()).toMatchObject({ saysSafeArea: { of: "the window", on: yield* pageCallsPlugin } });
	},
);

phoneProjects.it(
	"an iPhone gives the tab bar's controller and the page's scroll view the theme that the page names to the plugin it calls, and the page the phone's",
	[],
	function* ({ ios, syncs }) {
		yield* syncs("ios");

		expect(yield* ios()).toMatchObject({
			themesTabBars: { on: yield* pageCallsPlugin, page: "the phone's theme", themed: ["the bar's controller", "the page's scroll view"] },
		});
	},
);
