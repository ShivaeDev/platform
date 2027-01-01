import { DateTime } from "effect";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { Ago } from "#Ago.ts";
import { Datestamp } from "#Datestamp.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { ConnectedApps } from "#test/uses/ConnectedApps.ts";

// The clock of a story begins here.
const NOW = DateTime.makeUnsafe(0);
const PAST = [{ seconds: 30 }, { minutes: 5 }, { hours: 1 }, { hours: 24 }, { minutes: -2 }];
const { draws, it } = drawnStory;

it(
	"a moment is told in words, and counts on",
	[draws((h) => h.ul.children(...PAST.map((before, at) => h.li.key(`${at}`).children(Ago(h, DateTime.subtract(NOW, before))))))],
	function* (page) {
		expect(page.text("ul")).toBe("just now\n5 minutes ago\n1 hour ago\nyesterday\njust now");
		yield* page.timePasses("1 hour");
		expect(page.text("ul")).toBe("1 hour ago\n1 hour ago\n2 hours ago\nyesterday\n58 minutes ago");
	},
);

// The evening of the 11th in New York, and the 12th in UTC.
const LONG_AGO = DateTime.subtract(NOW, { days: 19, hours: 22 });

it(
	"after a week it is a date, in the words of a date that stands beside it",
	[draws((h) => h.ul.children(h.li(Ago(h, LONG_AGO)), h.li(Datestamp(h, LONG_AGO)), h.li(Datestamp(h, Day.make("1969-12-11")))))],
	function* (page) {
		yield* page.settle();
		const [first = ""] = page.text("ul").split("\n");
		expect(first).toContain("1969");
		expect(page.text("ul")).toBe([first, first, first].join("\n"));
	},
);

it(
	"a row says how fresh its app is, also to a screen reader",
	[draws((h) => ConnectedApps(h, [{ freshAt: new Date(-12 * 60_000), headline: "81.2 kg", name: "Withings" }]))],
	function* (page) {
		expect([page.controls("Withings").length, page.described("Withings")]).toStrictEqual([1, ["81.2 kg 12 minutes ago"]]);
		yield* page.presses("Withings");
		yield* page.timePasses("1 hour");
		expect([page.facts(), page.open()]).toStrictEqual([[["Synced", "1 hour ago"]], ["Withings"]]);
	},
);
