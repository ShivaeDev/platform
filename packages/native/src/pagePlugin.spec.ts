import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { pageCallsPlugin } from "#test/pageColorClaims.ts";
import { builtByVite, phoneProjects } from "#test/phoneProjects.ts";

phoneProjects.it(
	"the plugin that the page calls takes its color and reports taps on the selected tab on Android, and says the safe area and themes the tab bar on an iPhone",
	[builtByVite()],
	function* ({ androidPageColor, androidWatchesTabs, ios, syncs }) {
		yield* syncs();

		const plugin = yield* pageCallsPlugin;
		yield* outcomes([
			[
				"Android's color around the page",
				() => androidPageColor(),
				{
					hears: plugin,
					launchScreenWaits: "for the page's color, 3000 ms at most",
					paintsAgainAfterChange: true,
					paintsWhenTold: true,
				},
			],
			["Android's tab bar", () => androidWatchesTabs(), { of: "every button the bar builds", on: plugin, tells: "a tap on the selected tab" }],
			[
				"iPhone",
				() => ios(),
				{
					saysSafeArea: { of: "the window", on: plugin },
					themesTabBars: { on: plugin, page: "the phone's theme", themed: ["the bar's controller", "the page's scroll view"] },
				},
			],
		]);
	},
);
