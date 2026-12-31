import { expect, it } from "@effect/vitest";
import { DateTime, Effect, Schema } from "effect";
import { Locator, TestHost } from "effect/ui/testing";
import { form } from "#effectui/form/form.ts";
import { button, label, opened, radio, saving } from "#effectui/form/opened.ts";

const played = <A, E, R>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" })));

it.effect("a case of a TaggedUnion is saved as the case that was picked", () =>
	played(
		Effect.gen(function* () {
			const Share = Schema.Struct({ to: Schema.TaggedUnion({ everyone: { note: Schema.String }, onlyMe: { note: Schema.String } }) });
			const { command, saved } = saving(Share, (input) => input);
			const Form = form(command, (share, { save }) => [
				share.to("Who sees it", { everyone: ["Everyone", ({ note }) => note("Note")], onlyMe: ["Only me", ({ note }) => note("Note")] }),
				save("Share"),
			]);
			const play = yield* opened((h) => Form(h, {}));
			for (const [name, tag] of [
				["Only me", "onlyMe"],
				["Everyone", "everyone"],
			] as const) {
				yield* play.click(radio(name));
				yield* play.type(label("Note (optional)"), tag);
				yield* play.click(button("Share"));
				expect(saved.at(-1)).toEqual({ to: { _tag: tag, note: tag } });
			}
		}),
	),
);

it.effect("an emptied time is asked for again and says so before it is saved", () =>
	played(
		Effect.gen(function* () {
			const Quiet = Schema.Struct({ from: Schema.String.annotate({ format: "time" }) });
			const { command, saved } = saving(Quiet, (input) => input);
			const Form = form(command, (quiet, { autosave }) => [quiet.from("Quiet from"), autosave("Saved")]);
			const play = yield* opened((h) => Form(h, { props: { from: "22:00" } }));
			yield* play.type(label("Quiet from"), "");
			yield* play.expect(Locator.text("Not saved yet")).toExist();
			yield* play.change(label("Quiet from"), { value: "" });
			yield* play.expect(Locator.text("Pick a time")).toExist();
			expect(saved).toEqual([]);
		}),
	),
);

it.effect("an instant of Effect's DateTime is asked in the page's zone", () =>
	played(
		Effect.gen(function* () {
			const Session = Schema.Struct({ startsAt: Schema.DateTimeUtc });
			const { command, saved } = saving(Session, (input) => input);
			const Form = form(command, (session, { save }, { zone }: { readonly zone: string }) => [session.startsAt("When", { zone }), save("Book")]);
			const play = yield* opened((h) => Form(h, { props: { startsAt: DateTime.makeUnsafe("2027-01-04T18:00:00Z"), zone: "Europe/Berlin" } }));
			yield* play.expect(label("When, time")).toHaveValue("19:00");
			yield* play.type(label("When, time"), "20:15");
			yield* play.click(button("Book"));
			expect(saved.map(({ startsAt }) => DateTime.formatIso(startsAt))).toEqual(["2027-01-04T19:15:00.000Z"]);
		}),
	),
);
