import { Effect } from "effect";
import { Day } from "@shivaedev/identity/day.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { Calendar } from "#server/calendar/service.ts";
import { calendar, withStandIn } from "#test/calendar.ts";

const TUESDAY = { end: new Date("2026-03-03T22:00:00Z"), start: new Date("2026-03-03T06:00:00Z") };
const TIME = { end: new Date("2026-03-03T10:00:00Z"), start: new Date("2026-03-03T09:00:00Z") };
const SESSION = { id: "booking-7f3a", title: "Session with Bob", when: TIME };
const AT_GOOGLE = { end: "2026-03-03T10:00:00.000Z", start: "2026-03-03T09:00:00.000Z", title: "Session with Bob" };
const MOVED = {
	...SESSION,
	description: "Bring the notes",
	when: { end: new Date("2026-03-03T15:00:00Z"), start: new Date("2026-03-03T14:00:00Z") },
};
const MOVED_AT_GOOGLE = { ...AT_GOOGLE, description: "Bring the notes", end: "2026-03-03T15:00:00.000Z", start: "2026-03-03T14:00:00.000Z" };

calendar.it("the app reads when anna is busy that day, in whatever time zone Google answers", [], function* ({ busy, busyAtGoogle, connect }) {
	yield* connect("anna", "anna@gmail");
	yield* busyAtGoogle("anna@gmail", [
		{ end: "2026-03-02T13:00:00Z", start: "2026-03-02T12:00:00Z" },
		{ end: "2026-03-03T13:30:00+01:00", start: "2026-03-03T12:00:00+01:00" },
	]);

	yield* outcomes([
		["Tuesday", () => busy("anna", TUESDAY), [{ end: new Date("2026-03-03T12:30:00Z"), start: new Date("2026-03-03T11:00:00Z") }]],
		["a person without a calendar", () => Effect.flip(busy("bob", TUESDAY)), { _tag: "CalendarNotConnected" }],
	]);
});

calendar.it(
	"a booked session appears once in anna's calendar, moves, disappears and can come back",
	[],
	function* ({ atGoogle, connect, put, remove }) {
		yield* connect("anna", "anna@gmail");
		yield* put("anna", SESSION);
		yield* put("anna", SESSION);
		const booked = yield* atGoogle("anna@gmail");
		yield* put("anna", MOVED);
		const moved = yield* atGoogle("anna@gmail");
		yield* remove("anna", SESSION.id);
		yield* remove("anna", SESSION.id);
		const cancelled = yield* atGoogle("anna@gmail");
		yield* put("anna", SESSION);

		yield* outcomes([
			["booked, sent twice", booked, [{ events: [AT_GOOGLE], name: "Notes" }]],
			["moved", moved, [{ events: [MOVED_AT_GOOGLE], name: "Notes" }]],
			["cancelled twice", cancelled, [{ events: [], name: "Notes" }]],
			["booked again", () => atGoogle("anna@gmail"), [{ events: [AT_GOOGLE], name: "Notes" }]],
		]);
	},
);

calendar.it("whole days and a place reach anna's calendar", [], function* ({ atGoogle, connect, put }) {
	yield* connect("anna", "anna@gmail");
	yield* put("anna", { id: "stay", place: "Lake Como", title: "Holiday house", when: { from: Day.make("2026-12-30"), to: Day.make("2026-12-31") } });

	yield* outcomes([
		[
			"anna's calendar",
			() => atGoogle("anna@gmail"),
			[{ events: [{ end: "2027-01-01", location: "Lake Como", start: "2026-12-30", title: "Holiday house" }], name: "Notes" }],
		],
	]);
});

calendar.it(
	"the app makes its calendar again after anna deleted it at Google, and stays with that one",
	[],
	function* ({ atGoogle, connect, deleteCalendarAtGoogle, put, remove }) {
		yield* connect("anna", "anna@gmail");
		yield* put("anna", SESSION);
		yield* deleteCalendarAtGoogle("anna@gmail");
		yield* remove("anna", SESSION.id);
		yield* put("anna", SESSION);
		yield* put("anna", { ...SESSION, id: "booking-9c1d" });

		yield* outcomes([["anna's calendars of this app", () => atGoogle("anna@gmail"), [{ events: [AT_GOOGLE, AT_GOOGLE], name: "Notes" }]]]);
	},
);

calendar.it(
	"when anna takes the access away at Google every job says so until she connects again, and then her calendar goes on",
	[],
	function* ({ atGoogle, busy, connect, connection, googleRequests, put, remove, takeAccessAwayAtGoogle }) {
		yield* connect("anna", "anna@gmail");
		yield* put("anna", SESSION);
		yield* takeAccessAwayAtGoogle("anna@gmail");
		const first = yield* Effect.flip(busy("anna", TUESDAY));
		const asked = (yield* googleRequests()).length;

		yield* outcomes([
			["the first job after it", first, { _tag: "CalendarAccessLost", message: "Google no longer gives access to this person's calendar" }],
			["anna's connection", () => connection("anna"), "access lost"],
			["a booking", () => Effect.flip(put("anna", MOVED)), { _tag: "CalendarAccessLost" }],
			["a cancellation", () => Effect.flip(remove("anna", SESSION.id)), { _tag: "CalendarAccessLost" }],
			["requests that Google got for them", () => Effect.map(googleRequests(), (requests) => requests.length - asked), 0],
		]);

		yield* connect("anna", "anna@gmail");
		yield* put("anna", MOVED);
		yield* outcomes([
			["connected again", () => connection("anna"), "connected"],
			["the same calendar", () => atGoogle("anna@gmail"), [{ events: [MOVED_AT_GOOGLE], name: "Notes" }]],
		]);
	},
);

calendar.it("an outage at Google passes and is not taken for a lost access", [], function* ({ busy, connect, connection, googleIsDown }) {
	yield* connect("anna", "anna@gmail");
	yield* googleIsDown();

	yield* outcomes([
		[
			"during it",
			() => Effect.flip(busy("anna", TUESDAY)),
			{ _tag: "CalendarUnavailable", isTransient: true, message: "Google Calendar is unavailable: 503 internal_failure" },
		],
		["anna's connection", () => connection("anna"), "connected"],
		["after it", () => busy("anna", TUESDAY), []],
	]);
});

calendar.it(
	"an app's own stories connect people, read their calendar and take the access away without Google",
	[withStandIn],
	function* ({ finish, googleRequests, land, run, standIn, startConnecting }) {
		yield* standIn.isBusy("anna@gmail", [TIME]);
		yield* run(standIn.connected("anna", "anna@gmail"));
		const declined = yield* finish("bob", yield* land(standIn.decline(yield* startConnecting("bob"))));
		const agreed = yield* finish("bob", yield* land(yield* standIn.agree(yield* startConnecting("bob"), "bob@gmail")));
		const service = yield* run(Calendar);
		yield* run(service.put("anna", MOVED));
		const events = yield* standIn.events("anna@gmail");
		yield* run(service.remove("anna", MOVED.id));
		const busy = yield* run(service.busy("anna", TUESDAY));
		yield* standIn.takeAccessAway("anna@gmail");

		yield* outcomes([
			["busy", busy, [TIME]],
			["put", events, [MOVED]],
			["removed", () => standIn.events("anna@gmail"), []],
			["access taken away", () => Effect.flip(run(service.busy("anna", TUESDAY))), { _tag: "CalendarAccessLost" }],
			["bob agreed", agreed, "connected"],
			["bob declined", declined, "declined"],
			["requests to Google", () => googleRequests(), []],
		]);
	},
);
