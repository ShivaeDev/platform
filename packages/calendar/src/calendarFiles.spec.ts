import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { calendarLink } from "#calendarLink.ts";
import { calendar } from "#test/calendar.ts";

const SESSION = {
	cancelled: false,
	id: "booking-7",
	title: "Session with Zoë",
	when: { end: new Date("2026-03-03T10:00:00Z"), start: new Date("2026-03-03T09:00:00Z") },
};

calendar.it("anna taps the link on a page and gets the whole event under its name", [], function* ({ opens }) {
	const stay = {
		description: "https://example.com/house",
		id: "stay-7",
		place: "Lake Como, Italy",
		title: "Zoë's house",
		when: { from: Day.make("2026-03-05"), to: Day.make("2026-03-06") },
	};

	const { file, headers, status } = yield* opens(calendarLink(stay));

	expect(status).toBe(HttpStatus.fromLiteral("Ok"));
	expect(headers.get("content-type")).toBe("text/calendar; charset=utf-8");
	expect(headers.get("content-disposition")).toBe(`inline; filename="event.ics"; filename*=UTF-8''Zo%C3%AB%27s%20house.ics`);
	expect(file.replace(/@127\.0\.0\.1:\d+/u, "@app.example").split("\r\n")).toStrictEqual([
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//ShivaeDev//Platform//EN",
		"BEGIN:VEVENT",
		"UID:stay-7@app.example",
		"DTSTAMP:20260302T080000Z",
		"SEQUENCE:29540640",
		"DTSTART;VALUE=DATE:20260305",
		"DTEND;VALUE=DATE:20260307",
		"TRANSP:TRANSPARENT",
		"SUMMARY:Zoë's house",
		String.raw`LOCATION:Lake Como\, Italy`,
		"DESCRIPTION:https://example.com/house",
		"STATUS:CONFIRMED",
		"END:VEVENT",
		"END:VCALENDAR",
		"",
	]);
});

// An installed app keeps the version it came with for months. A change that breaks this link breaks every link in it.
calendar.it("a link that an older app made still opens, and half of one says what to do", [], function* ({ opens }) {
	const older =
		"/api/calendar-file/eyJkZXNjcmlwdGlvbiI6IiIsImlkIjoiYm9va2luZy03IiwicGxhY2UiOiJIYXJib3VyIiwidGl0bGUiOiJEaW5uZXIiLCJ3aGVuIjp7ImVuZCI6IjIwMjctMDMtMDVUMjA6MDA6MDAuMDAwWiIsInN0YXJ0IjoiMjAyNy0wMy0wNVQxODowMDowMC4wMDBaIn19";

	yield* outcomes([
		["the link", () => opens(older), { file: expect.stringContaining("DTSTART:20270305T180000Z\r\nDTEND:20270305T200000Z"), status: 200 }],
		["half of it", () => opens(older.slice(0, 80)), { file: expect.stringContaining("Reload the page"), status: 404 }],
	]);
});

calendar.it(
	"the link in a mail says what is true when anna opens it: booked, then called off as a newer version, then gone",
	[],
	function* ({ mailedSessionsAre, opens, timePasses }) {
		yield* mailedSessionsAre(SESSION, { ...SESSION, id: "booking-8", when: { end: null, start: SESSION.when.start } });
		const booked = yield* opens("/api/sessions");
		yield* timePasses("1 hour");
		yield* mailedSessionsAre({ ...SESSION, cancelled: true });
		const calledOff = yield* opens("/api/sessions");
		yield* mailedSessionsAre();

		yield* outcomes([
			[
				"booked",
				booked.file.match(/^(?:SEQUENCE|DTEND|DURATION|STATUS).*$/gmu),
				["SEQUENCE:29540640", "DTEND:20260303T100000Z", "STATUS:CONFIRMED", "SEQUENCE:29540640", "DURATION:PT0S", "STATUS:CONFIRMED"],
			],
			["called off", calledOff.file.match(/^(?:SEQUENCE|STATUS).*$/gmu), ["SEQUENCE:29540700", "STATUS:CANCELLED"]],
			["gone", () => opens("/api/sessions"), { file: "This event is no longer there.", status: 404 }],
		]);
	},
);

calendar.it(
	"ids that would overwrite another event in anna's calendar are refused, and the message says how to write them",
	[],
	function* ({ refusal }) {
		yield* outcomes([
			["a number of a table", () => refusal({ ...SESSION, id: "7" }), expect.stringContaining("such as booking-7 in place of 7")],
			["the same id twice", () => refusal(SESSION, SESSION), expect.stringContaining("an id of its own for every event")],
		]);
	},
);
