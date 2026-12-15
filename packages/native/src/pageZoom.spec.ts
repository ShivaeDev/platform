import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { pageWithViewport, phoneProjects } from "#test/phoneProjects.ts";

const OWN = { "viewport-fit": "cover", "width": "device-width" };
const ONE_SCALE = { "initial-scale": "1", "maximum-scale": "1", "minimum-scale": "1" };

phoneProjects.it(
	"the phone's page never zooms, while the website keeps the viewport that the app wrote",
	[],
	function* ({ buildsSite, syncs, viewports }) {
		yield* outcomes([
			["sync", () => syncs("ios"), ["ios/: written"]],
			["website's build", () => buildsSite(), "built"],
			["phone", () => viewports("dist-native/page"), [{ ...OWN, ...ONE_SCALE }]],
			["website", () => viewports("dist"), [{ ...OWN, "initial-scale": "1" }]],
		]);
	},
);

phoneProjects.it(
	"an app whose own viewport lets the person zoom gets the one scale on the phone and keeps its other settings there",
	[
		pageWithViewport(
			"allows zoom up to 5 and more on a second one",
			'<meta name="viewport" content="width=device-width, maximum-scale=5, interactive-widget=resizes-content, viewport-fit=cover" />',
			'<meta name="viewport" content="width=device-width, viewport-fit=cover, minimum-scale=0.5, maximum-scale=10" />',
		),
	],
	function* ({ syncs, viewports }) {
		yield* outcomes([
			["sync", () => syncs("ios"), ["ios/: written"]],
			[
				"phone",
				() => viewports("dist-native/page"),
				[
					{ ...OWN, ...ONE_SCALE, "interactive-widget": "resizes-content" },
					{ ...OWN, ...ONE_SCALE },
				],
			],
		]);
	},
);
