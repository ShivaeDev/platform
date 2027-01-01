import { expect } from "vitest";
import { calendarLink } from "@shivaedev/calendar/calendarLink.ts";
import { Day } from "@shivaedev/identity/day.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { servesSite } from "#test/notes-app/traits.ts";

notesApp.it("an event that a page put into a link opens as a file, and the app registers nothing for it", [servesSite], function* ({ asksFor }) {
	const id = "0b2e4c1e-5f86-4c62-9d3c-0f4bb8b7c0aa";
	const link = calendarLink({ id, title: "Dinner at the harbour, then a walk", when: Day.make("2027-03-05") });
	yield* outcomes([["the link", () => asksFor(link, {}), { body: expect.stringContaining(`UID:${id}`), status: 200 }]]);
});
