import { expect } from "vitest";
import { formatMonth, Month } from "@shivaedev/identity/month.ts";
import { MonthLinks } from "#MonthLinks.ts";
import { drawnStory } from "#test/drawnStory.ts";

const months = [Month.make("2026-12"), Month.make("2027-01")];

drawnStory.it(
	"in new york december is called december, and each month leads to the months around it",
	[
		drawnStory.draws((h) =>
			h.section.children(
				...months.flatMap((month) => [
					h.h2(formatMonth(month, { locale: "en" })),
					MonthLinks(h, month, { href: (other) => `/budget?month=${other}` }),
				]),
			),
		),
	],
	function* ({ controls, text }) {
		expect(text("section")).toBe("December 2026\nJanuary 2027");
		expect(["Previous month", "Next month"].map((name) => controls(name).map((link) => link.getAttribute("href")))).toStrictEqual([
			["/budget?month=2026-11", "/budget?month=2026-12"],
			["/budget?month=2027-01", "/budget?month=2027-02"],
		]);
	},
);
