import { outcomes } from "#server/outcomes.ts";
import { loadingScreen } from "#test/loadingScreen.tsx";

const MISSING = 'died: The screen has 0 matches for button named "Save".';

loadingScreen.it(
	"find lasts past its 3 s limit while the screen shows that it is loading or its client is busy",
	[],
	function* ({ findsSave, findsSaveText }) {
		yield* outcomes([
			["a status", () => findsSave({ indicator: "status" }), "succeeded after 5000 ms"],
			["a busy element", () => findsSave({ indicator: "busy" }), "succeeded after 5000 ms"],
			["a busy root", () => findsSave({ indicator: "root busy" }), "succeeded after 5000 ms"],
			["Loading…", () => findsSave({ indicator: "text" }), "succeeded after 5000 ms"],
			["Loading...", () => findsSave({ indicator: "text dots" }), "succeeded after 5000 ms"],
			["a dialog", () => findsSave({ indicator: "dialog" }), "succeeded after 5000 ms"],
			["a native dialog", () => findsSave({ indicator: "native dialog" }), "succeeded after 5000 ms"],
			["a request of the client", () => findsSave({ indicator: "none", signalled: true }), "succeeded after 5020 ms"],
			["finding text", () => findsSaveText({ indicator: "status" }), "succeeded after 5000 ms"],
		]);
	},
);

loadingScreen.it("find ends at 3 s when nothing in its scope shows loading", [], function* ({ findsSave }) {
	yield* outcomes([
		["no indicator", () => findsSave({ indicator: "none" }), `${MISSING} after 3000 ms`],
		["a hidden indicator", () => findsSave({ hidden: true, indicator: "status" }), `${MISSING} after 3000 ms`],
		["a closed dialog", () => findsSave({ indicator: "closed dialog" }), `${MISSING} after 3000 ms`],
		["a dialog outside the scope", () => findsSave({ indicator: "dialog", scope: ".controls" }), `${MISSING} after 3000 ms`],
	]);
});

loadingScreen.it("a longer find ends at 10 s, or at the limit its story gave", [], function* ({ findsSave }) {
	yield* outcomes([
		["loading never ends", () => findsSave({ delay: 60_000, indicator: "status" }), `${MISSING} after 10000 ms`],
		["the story's own limit", () => findsSave({ delay: 60_000, indicator: "status", timeout: 40 }), `${MISSING} after 40 ms`],
	]);
});

loadingScreen.it("settle gives a page that loads slowly on a busy machine 10 s", [], function* ({ settles }) {
	yield* outcomes([
		["loading ends", () => settles({ delay: 9000, indicator: "none", signalled: true }), "succeeded after 9000 ms"],
		[
			"loading never ends",
			() => settles({ delay: 60_000, indicator: "none", signalled: true }),
			"died: The screen did not settle within 10000ms. after 10000 ms",
		],
	]);
});

loadingScreen.it(
	"a role and name for a native field fail at once, since no wait can fix them",
	[],
	function* ({ findsSearchByRole, losesSearchByRole }) {
		const refused = 'died: The screen\'s textbox named "Search" is a native form field. after 0 ms';
		yield* outcomes([
			["find", () => findsSearchByRole({ indicator: "status" }), refused],
			["gone", () => losesSearchByRole({ indicator: "status" }), refused],
		]);
	},
);
