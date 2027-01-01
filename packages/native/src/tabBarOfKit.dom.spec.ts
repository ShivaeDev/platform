import { expect } from "vitest";
import { diaryOn, phoneTabs } from "#test/tabbed/story.tsx";

for (const system of ["Android", "iOS"] as const) {
	phoneTabs.it(
		`on ${system}, the phone draws the tab bar of kit, and a tap presses the page's own link`,
		[diaryOn(system)],
		function* ({ badges, bar, click, follow, heading, selected, taps }) {
			expect((yield* bar())?.tabs).toStrictEqual([
				{ icon: "circle", title: "Today" },
				{ icon: "circle", title: "" },
				{ icon: "path path", title: "Body" },
			]);
			yield* click("Receive a message");
			yield* click("Receive a message");
			expect((yield* badges())?.tabs).toStrictEqual(["2", undefined, undefined]);

			yield* taps("Body");
			expect([yield* heading(), yield* selected()]).toStrictEqual(["Body", "Body"]);
			yield* follow("Weight");
			yield* taps("Body");
			expect([yield* heading(), yield* selected()]).toStrictEqual(["Body", "Body"]);
		},
	);
}

phoneTabs.it("a page that belongs to no tab keeps the one the person came from", [diaryOn("Android")], function* ({ click, follow, selected, taps }) {
	yield* taps("Body");
	yield* taps("Today");
	yield* click("Receive a hint");
	yield* follow("Settings");
	expect(yield* selected()).toBe("Today");
});

phoneTabs.it("the button between the tabs opens its sheet, and the bar is away until it closes", [diaryOn("Android")], function* (phone) {
	yield* phone.taps("");
	expect(yield* phone.bar()).toBeUndefined();
	yield* phone.halfSecondPasses();
	yield* phone.click("Done");
	expect([yield* phone.selected(), yield* phone.heading()]).toStrictEqual(["Today", "Today"]);
});

phoneTabs.it("the bar goes when an iPad's window gets too wide for the page to have one", [diaryOn("iOS")], function* ({ bar, widensWindow }) {
	yield* widensWindow();
	expect(yield* bar()).toBeUndefined();
});

phoneTabs.it("tabs that show another part of the same page", [diaryOn("Android")], function* ({ badges, follow, heading, selected, taps }) {
	yield* follow("A list");
	expect([yield* selected(), (yield* badges())?.tabs]).toStrictEqual(["Swipe", [undefined, "a dot", undefined]]);
	yield* taps("Matches");
	expect([yield* selected(), yield* heading()]).toStrictEqual(["Matches", "matches"]);
	yield* taps("Swipe");
	expect([yield* selected(), yield* heading()]).toStrictEqual(["Swipe", "rate"]);
});
