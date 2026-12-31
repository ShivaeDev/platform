import { expect, it } from "@effect/vitest";
import { Deferred, Effect } from "effect";
import { HtmlLocator } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { addItem, createList } from "#effectui/form/apps/bothAndMeander.ts";
import { bookSession, changeWater, coachAccess, logPortion, sendTimes, servePlate, workoutNote } from "#effectui/form/apps/marginalia.ts";
import * as Of from "#effectui/form/apps/schemas.ts";
import { button, checkbox, label, opened, radio, saving } from "#effectui/form/opened.ts";

const ID = "7b0f4f0e-7a55-4a3e-9a58-0f1c8f1f3c11";
const played = <A, E, R>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" })));

it.effect("a plate from a pot counts as you type and is served to the person picked", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.ServePlate, (input) => input);
			const Form = servePlate(command);
			const props = {
				eaterId: null,
				left: { calories: 1000, grams: 500, name: "Chili" },
				loggedAt: new Date(0),
				meal: "lunch",
				people: [["ada", "Ada"]],
				potId: ID,
			} as const;
			const play = yield* opened((h) => Form(h, { props }));
			yield* play.click(radio("Weight"));
			yield* play.type(label("On the plate (g)"), "250");
			yield* play.expect(Locator.text("500 kcal")).toExist();
			yield* play.expect(button("Log this plate")).toExist();
			yield* play.click(radio("Ada"));
			yield* play.click(button("Serve this plate"));
			expect(saved).toMatchObject([{ eaterId: "ada", loggedAt: new Date(0), meal: "lunch", potId: ID, serving: { grams: 250, kind: "grams" } }]);
		}),
	),
);

it.effect("a preset fills the amount of a portion, and an exact one leaves the bounds of an estimate behind", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.LogPortion, (input) => input);
			const Form = logPortion(command);
			const props = { drink: false, drinkable: false, foodId: ID, loggedAt: new Date(0), meal: "snack", presets: [100, 150] } as const;
			const play = yield* opened((h) => Form(h, { props }));
			yield* play.click(radio("Estimate"));
			yield* play.type(label("At least (optional)"), "90");
			yield* play.type(label("Amount (g)"), "100");
			yield* play.click(radio("Exact"));
			yield* play.expect(label("Amount (g)")).toHaveValue("100");
			yield* play.click(button("150 g"));
			yield* play.expect(label("Amount (g)")).toHaveValue("150");
			yield* play.click(button("Log 150"));
			expect(saved).toMatchObject([{ drink: false, quantity: { amount: 150, certainty: "exact" } }]);
			expect(saved[0]?.quantity).toEqual({ amount: 150, certainty: "exact" });
		}),
	),
);

it.effect("a session is booked at the coach's local time, and a place kind brings its own address", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.Booking, (input) => input);
			const Form = bookSession(command);
			const props = {
				clients: [
					["ada", "Ada"],
					["bea", "Bea"],
				],
				known: { online: "meet.test/me", place: "Gym" },
				minutes: 60,
				zone: "Europe/Berlin",
			} as const;
			const play = yield* opened((h) => Form(h, { props }));
			yield* play.click(radio("Bea"));
			yield* play.type(label("When, date"), "2027-03-28");
			yield* play.type(label("When, time"), "02:30");
			yield* play.click(radio("In person"));
			yield* play.expect(label("Address (optional)")).toHaveValue("Gym");
			yield* play.click(radio("Online"));
			yield* play.expect(label("Link (optional)")).toHaveValue("meet.test/me");
			yield* play.click(radio("4 weeks"));
			yield* play.click(button("Book 4 sessions"));
			yield* play.expect(Locator.text("The clocks change then. Pick another time")).toExist();
			yield* play.type(label("When, time"), "09:30");
			yield* play.click(button("Book 4 sessions"));
			expect(saved).toMatchObject([
				{ clientId: "bea", minutes: 60, placeDetail: "meet.test/me", placeKind: "online", startsAt: new Date("2027-03-28T07:30:00Z"), weeks: 3 },
			]);
		}),
	),
);

it.effect("an instant that nobody touched keeps its seconds", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.WaterChange, (input) => input);
			const Form = changeWater(command);
			const loggedAt = new Date("2026-12-31T08:15:42.123Z");
			const play = yield* opened((h) => Form(h, { props: { amountMl: 250, deleted: false, id: ID, loggedAt, version: 3, zone: "Asia/Tokyo" } }));
			yield* play.expect(label("When, time")).toHaveValue("17:15");
			yield* play.type(label("Amount (mL)"), "300");
			yield* play.click(button("Save water"));
			expect(saved).toEqual([{ amountMl: 300, deleted: false, id: ID, loggedAt, version: 3 }]);
		}),
	),
);

it.effect("times go to everyone picked, and taking one back unpicks it", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.SendTimes, (input) => input);
			const Form = sendTimes(command);
			const free = [
				[new Date(1), "Mon 9:00"],
				[new Date(2), "Tue 9:00"],
			] as const;
			const play = yield* opened((h) =>
				Form(h, {
					props: {
						clients: [
							["ada", "Ada"],
							["bea", "Bea"],
						],
						free,
					},
				}),
			);
			yield* play.click(button("Send 0 times to 0 clients"));
			yield* play.expect(Locator.text("Pick somebody")).toExist();
			yield* play.click(checkbox("Ada"));
			yield* play.click(checkbox("Bea"));
			yield* play.click(checkbox("Ada"));
			yield* play.click(checkbox("Tue 9:00"));
			yield* play.click(button("Send 1 times to 1 clients"));
			expect(saved).toEqual([{ clientIds: ["bea"], note: "", times: [new Date(2)] }]);
		}),
	),
);

it.effect("each tap on a coach's access saves, and a tap during a save goes out after it", () =>
	played(
		Effect.gen(function* () {
			const gate = yield* Deferred.make<void>();
			const { command, saved } = saving(Of.Grant, (input) => input);
			const Form = coachAccess({ ...command, run: (input) => Effect.tap(command.run(input), () => Deferred.await(gate)) });
			const off = { body: "off", food: "off", training: "off", water: "off" } as const;
			const play = yield* opened((h) => Form(h, { props: { coachId: "c", grants: off } }));
			const food = (name: string) => Locator.inside(HtmlLocator.role("radiogroup", { name: "Food" }), radio(name));
			yield* play.click(food("View"));
			yield* play.expect(Locator.text("Saving…")).toExist();
			yield* play.click(food("Manage"));
			yield* Deferred.succeed(gate, undefined);
			yield* play.expect(Locator.text("Changes save as you make them.")).toExist();
			expect(saved.map(({ grants }) => grants.food)).toEqual(["view", "manage"]);
			expect(saved[1]?.grants).toEqual({ ...off, food: "manage" });
		}),
	),
);

it.effect("a note saves when its field is left, once, and only when it changed", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.NoteText, (input) => input);
			const Form = workoutNote(command);
			const play = yield* opened((h) => Form(h, { props: { id: ID, note: "Slow" } }));
			yield* play.type(label("Note (optional)"), "Slower");
			expect(saved).toEqual([]);
			yield* play.change(label("Note (optional)"), { value: "Slower" });
			yield* play.change(label("Note (optional)"), { value: "Slower" });
			expect(saved).toEqual([{ id: ID, note: "Slower" }]);
		}),
	),
);

it.effect("the name of a list follows its kind until someone writes their own", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.CreateList, (input) => input);
			const Form = createList(command);
			const play = yield* opened((h) => Form(h, { props: { spaceId: "s" } }));
			yield* play.click(radio("Food"));
			yield* play.expect(label("List name")).toHaveValue("Food");
			yield* play.click(radio("Ideas"));
			yield* play.expect(label("List name")).toHaveValue("Ideas");
			yield* play.type(label("List name"), "Summer");
			yield* play.click(radio("Shopping"));
			yield* play.click(button("Create list"));
			expect(saved).toEqual([{ kind: "shop", name: "Summer", spaceId: "s" }]);
		}),
	),
);

it.effect("an item takes the photo its picker chose and only the details its kind asks for", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Of.AddItem, (input) => input);
			const Form = addItem(command);
			const details = { day: null, distance: null, link: null, place: null, price: null, ways: [] };
			const play = yield* opened((h) => Form(h, { props: { asked: ["place", "ways"], details, listId: "l", photoId: null } }));
			yield* play.type(label("Title"), "Pottery");
			yield* play.click(checkbox("Cook"));
			yield* play.click(checkbox("Go out"));
			yield* play.click(button("Add a photo"));
			yield* play.expect(Locator.text("The one you chose")).toExist();
			yield* play.click(button("Add item"));
			expect(saved).toEqual([
				{
					description: "",
					details: { day: null, distance: null, link: null, place: null, price: null, ways: ["cook", "out"] },
					listId: "l",
					photoId: "photo-1",
					sayYes: false,
					title: "Pottery",
				},
			]);
		}),
	),
);
