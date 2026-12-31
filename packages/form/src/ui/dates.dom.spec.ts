import { DateTime, Schema } from "effect";
import { expect } from "vitest";
import { Booking, bookSession } from "#test/apps/sessions.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

forms.it(
	"a session is booked at the coach's local time, and a time that the clocks skip is refused",
	[
		shows((server) => {
			const Form = bookSession(server.saves(Booking));
			const props = { clients: [["bea", "Bea"]], known: { online: "meet.test/me", place: "Gym" }, minutes: 60, zone: "Europe/Berlin" } as const;
			return (h) => Form(h, { props });
		}),
	],
	function* ({ got, picks, presses, text, types }) {
		yield* picks("Bea");
		yield* types("When, date", "2027-03-28");
		yield* types("When, time", "02:30");
		yield* picks("Online");
		yield* picks("4 weeks");
		yield* presses("Book 4 sessions");
		expect(text()).toContain("The clocks change then. Pick another time");

		yield* types("When, time", "09:30");
		yield* presses("Book 4 sessions");

		expect(got()).toMatchObject([
			{ clientId: "bea", minutes: 60, placeDetail: "meet.test/me", placeKind: "online", startsAt: new Date("2027-03-28T07:30:00Z"), weeks: 3 },
		]);
	},
);

const Water = Schema.Struct({ amountMl: Schema.Int, id: Schema.String, loggedAt: Schema.DateFromString });

forms.it(
	"a time shows in the zone of the person who reads it, and one that she leaves alone keeps its seconds",
	[
		shows((server) => {
			const Form = form(server.saves(Water), (water, { save }, { zone }: { readonly zone: string }) => [
				water.amountMl("Amount"),
				water.loggedAt("When", { zone }),
				save("Save water"),
			]);
			return (h) => Form(h, { props: { amountMl: 250, id: "1", loggedAt: new Date("2026-12-31T08:15:42.123Z"), zone: "Asia/Tokyo" } });
		}),
	],
	function* ({ got, presses, types, value }) {
		expect(value({ label: "When, time" })).toBe("17:15");

		yield* types("Amount", "300");
		yield* presses("Save water");

		expect(got()).toMatchObject([{ amountMl: 300, loggedAt: new Date("2026-12-31T08:15:42.123Z") }]);
	},
);

const Session = Schema.Struct({ startsAt: Schema.DateTimeUtc });

forms.it(
	"an instant of Effect's DateTime is asked and saved like a Date",
	[
		shows((server) => {
			const Form = form(server.saves(Session), (session, { save }) => [session.startsAt("When", { zone: "Europe/Berlin" }), save("Book")]);
			return (h) => Form(h, { props: { startsAt: DateTime.makeUnsafe("2027-01-04T18:00:00Z") } });
		}),
	],
	function* ({ got, presses, types, value }) {
		expect(value({ label: "When, time" })).toBe("19:00");

		yield* types("When, time", "20:15");
		yield* presses("Book");

		expect(got()).toStrictEqual([{ startsAt: DateTime.makeUnsafe("2027-01-04T19:15:00Z") }]);
	},
);

const Quiet = Schema.Struct({ from: Schema.String.annotate({ format: "time" }) });

forms.it(
	"an emptied time is asked for again and is not saved",
	[
		shows((server) => {
			const Form = form(server.saves(Quiet), (quiet, { autosave }) => [quiet.from("Quiet from"), autosave("Saves by itself")]);
			return (h) => Form(h, { props: { from: "22:00" } });
		}),
	],
	function* ({ got, text, types }) {
		yield* types("Quiet from", "");

		expect(text()).toContain("Pick a time");
		expect(got()).toStrictEqual([]);
	},
);
