import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { FIRST_TICKET } from "#test/notes/questions.ts";
import { notesApp } from "#test/notes/story.ts";
import { DOOR_CODE } from "#test/trips/Cabin.ts";

const ROME = "Rome with ticket 9007199254740993, planned at 2026-11-10T09:30:00.000Z";
const BROKE = "failed with internal server error: The notes app broke.";
const RESTS = "failed with service unavailable: The notes app is resting. Try again in a minute.";

for (const by of ["socket", "post"] as const) {
	notesApp.it(
		`by ${by}, alice gets what the app returned, the refusal it declared, or its own words for what went wrong in it`,
		[],
		function* ({ alice, theServer }) {
			yield* outcomes([
				["a command's result", () => alice.plansTrip("Rome", { by }), ROME],
				["a command's refusal", () => alice.plansTrip("Rome", { by }), "failed with title taken: You already have a trip with that title"],
				[
					"a refusal as the app checks it",
					() => alice.plansTrip("Oslo", { by, last: 90 }),
					"failed with bad request: A trip takes thirty days at most",
				],
				[
					"a command that uses another",
					() => alice.plansTripAgain(FIRST_TICKET, { by }),
					"Rome, again with ticket 9007199254740994, planned at 2026-11-10T09:30:00.000Z",
				],
				["the other's refusal", () => alice.plansTripAgain(FIRST_TICKET, { by }), "failed with title taken: You already have a trip with that title"],
				["a query's result", () => alice.asksForTrips(by), "Rome, Rome, again"],
				[
					"a stream that is refused",
					() => alice.hearsWeather("is refused", by),
					["sunny", "failed with not found: The cabin has no weather station"],
				],
				["a stream that breaks", () => alice.hearsWeather("breaks", by), ["sunny", BROKE]],
			]);

			yield* theServer.tripsHave("a crash");
			yield* outcomes([
				["a command in a crash", () => alice.plansTrip("Oslo", { by }), BROKE],
				["a query in a crash", () => alice.asksForTrips(by), BROKE],
			]);

			yield* theServer.tripsHave("an overloaded database");
			yield* outcomes([
				["a command in an overload", () => alice.plansTrip("Oslo", { by }), RESTS],
				["a query in an overload", () => alice.asksForTrips(by), RESTS],
			]);
		},
	);
}

notesApp.it("a live view shows the app's own words for a crash and for an overloaded database", [], function* ({ alice, bob, theServer }) {
	yield* theServer.tripsHave("a crash");
	yield* alice.opens("my trips");
	yield* theServer.tripsHave("an overloaded database");
	yield* bob.opens("my trips");

	yield* outcomes([
		["in a crash", () => alice.sees("my trips"), BROKE],
		["in an overload", () => bob.sees("my trips"), RESTS],
	]);
});

notesApp.it(
	"a trip that ends before it starts is refused in alice's own app, and the server never hears of it",
	[],
	function* ({ alice, theServer }) {
		yield* alice.plansTrip("Rome");

		yield* outcomes([
			["as written down", () => alice.plansTrip("Oslo", { first: 7, last: 1 }), "failed with bad request: A trip starts before it ends"],
			["as sent", () => alice.plansTripAgain(FIRST_TICKET, { first: 7, last: 1 }), "failed with bad request: A trip starts before it ends"],
			["commands the server ran", () => theServer.operationSpans(), ["Trips.plan"]],
		]);
	},
);

notesApp.it("a time and a number too large for JavaScript reach bob's open view whole, and it follows them", [], function* ({ alice, bob }) {
	yield* alice.opens("my trips");
	yield* alice.plansTrip("Rome");
	yield* bob.opens("the first trip");
	yield* bob.renamesTrip(1, "Paris", 0);

	yield* outcomes([
		["bob's view", () => bob.shown("the first trip"), [ROME, ROME.replace("Rome", "Paris")]],
		["alice's list", () => alice.shown("my trips"), ["", "Rome", "Paris"]],
	]);
});

notesApp.it("whoever saves on top of a change they have not seen is told to refresh, and the first change stays", [], function* ({ alice, bob }) {
	yield* alice.plansTrip("Rome");

	yield* outcomes([
		["bob renames it", () => bob.renamesTrip(1, "Paris", 0), "now version 1"],
		[
			"alice renames what she saw",
			() => alice.renamesTrip(1, "Oslo", 0),
			"failed with conflict: This was changed or deleted since you loaded it. Refresh and try again.",
		],
		["the trip", () => alice.asksForTrips(), "Paris"],
		["bob cancels it", () => bob.cancelsTrip(1, 1), "done"],
		["alice cancels it in the app's words", () => alice.cancelsTrip(1, 1), "failed with not found: That trip is gone"],
	]);
});

notesApp.it("a stored door code never leaves the server, also when a handler returns it by mistake", [], function* ({ alice, theServer }) {
	yield* outcomes([
		["returned where the contract names the public part", () => alice.readsDoor(), '{"name":"Front door"}'],
		[
			"returned where the contract names the stored door",
			() => alice.readsStoredDoor(),
			`died with Failed to encode response for RPC "cabin.storedDoor": Cannot encode Redacted\n  at ["value"]["code"]`,
		],
		["alice's computer got the code", () => alice.received(DOOR_CODE), false],
		["the server's reports have the code", () => theServer.hasReported(DOOR_CODE), false],
		["the server's reports name the field", () => theServer.hasReported('["code"]'), true],
	]);
});

notesApp.it("the server's traces name each operation after its module", [], function* ({ alice, theServer }) {
	yield* alice.plansTrip("Rome");
	yield* alice.asksForTrips();
	yield* alice.writes("One");

	expect(yield* theServer.operationSpans()).toStrictEqual(["Trips.plan", "Trips.mine", "Notes.write"]);
});
