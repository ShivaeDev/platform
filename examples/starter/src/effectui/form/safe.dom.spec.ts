import { expect, it } from "@effect/vitest";
import { Deferred, Effect, Schema } from "effect";
import { Command, Route, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Locator, TestHost } from "effect/ui/testing";
import { form } from "#effectui/form/form.ts";
import { button, label, opened, radio, saving } from "#effectui/form/opened.ts";
import { Serving } from "#effectui/form/plate.ts";

const played = <A, E, R>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" })));

// Both's rating: a note that the partner may read later, about one title.
const Rating = Schema.Struct({
	itemId: Schema.String,
	note: Schema.String.check(Schema.isMaxLength(400)).annotate({ sensitive: true }),
});
const twoTitles = Html.component({ message: Schema.Literal("next"), model: Schema.String, name: "Titles" });

it.effect("a note typed about one title never reaches the next one", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Rating, (input) => input);
			const Form = form(command, (rating, { save }) => [rating.note("Your note"), save("Save rating")]);
			const Titles = twoTitles.make({
				init: () => "alien",
				update: () => "heat",
				view: (h, itemId) => h.div(Form(h, { props: { itemId } }), h.button.on("click", "next").children("Next title")),
			});
			const play = yield* opened((h) => Titles(h, {}));
			yield* play.type(label("Your note (optional)"), "Too scary for me");
			yield* play.click(button("Next title"));
			yield* play.expect(label("Your note (optional)")).toHaveValue("");
			yield* play.type(label("Your note (optional)"), "Great");
			yield* play.click(button("Save rating"));
			expect(saved).toEqual([{ itemId: "heat", note: "Great" }]);
		}),
	),
);

it.effect("a save refused after the page moved on is a notice, not an error on the next title", () =>
	played(
		Effect.gen(function* () {
			const answer = yield* Deferred.make<never, { readonly _tag: string; readonly field: string; readonly message: string }>();
			const Form = form({ name: "rate", payload: Rating, run: () => Deferred.await(answer) }, (rating, { save }) => [
				rating.note("Your note"),
				save("Save rating"),
			]);
			const Titles = twoTitles.make({
				init: () => "alien",
				update: () => "heat",
				view: (h, itemId) => h.div(Form(h, { props: { itemId } }), h.button.on("click", "next").children("Next title")),
			});
			const play = yield* opened((h) => Titles(h, {}));
			yield* play.type(label("Your note (optional)"), "Too scary for me");
			yield* play.click(button("Save rating"));
			yield* play.click(button("Next title"));
			yield* play.type(label("Your note (optional)"), "Great");
			yield* Deferred.fail(answer, { _tag: "Taken", field: "note", message: "Already rated" });
			yield* TestHost.settle;
			yield* play.expect(label("Your note (optional)")).toHaveAttribute("aria-invalid", "false");
			yield* play.expect(label("Your note (optional)")).toHaveValue("Great");
			yield* play.expect(button("Save rating")).toExist();
		}),
	),
);

const At = Route.union({ Away: Route.make("/away"), Home: Route.make("/") });
const Navigation = Router.navigable(At);
const Message = UiSchema.TaggedEnum({ Changed: { route: At }, Left: {} });

it.effect("leaving a page writes nothing that was typed into the browser's history", () => {
	const history = Router.memoryHistory("/");
	return played(
		Effect.gen(function* () {
			const Form = form(saving(Rating, (input) => input).command, (rating, { save }) => [rating.note("Your note"), save("Save rating")]);
			const App = Html.component({ message: Message, model: Schema.Struct({ route: At }), name: "App" }).make({
				init: () => ({ route: At.Home() }),
				subscriptions: ({ model }) => [Router.subscription(At, model.route, (route) => Message.Changed({ route }))],
				update: { Changed: ($, { route }) => $.set({ route }), Left: ($) => $.run(Navigation.Away.push().pipe(Command.asNoop)) },
				view: (h, { route }) =>
					h.div(route._tag === "Home" && Form(h, { props: { itemId: "alien" } }), h.button.on("click", Message.Left()).children("Leave")),
			});
			const play = yield* opened((h) => App(h, {}));
			yield* play.type(label("Your note (optional)"), "Too scary for me");
			yield* play.click(button("Leave"));
			expect(history.entries()).toEqual(["/", "/away"]);
			history.go(-1);
			expect(JSON.stringify(history.current().state)).toContain("Home");
			expect(JSON.stringify(history.current().state)).not.toContain("scary");
		}).pipe(Effect.provide(Router.memory({ history, routes: At }))),
	);
});

it.effect("fields of a row that the command does not name are not sent, and markup stays text", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Rating, (input) => input);
			const Form = form(command, (rating, { save }) => [rating.note("Your <img src=x onerror=alert(1)> note"), save("Save rating")]);
			const row = { itemId: "alien", note: "Fine", partnerAnswer: "no" };
			const play = yield* opened((h) => Form(h, { props: row }));
			yield* play.expect(label("Your <img src=x onerror=alert(1)> note (optional)")).toHaveValue("Fine");
			yield* play.click(button("Save rating"));
			expect(saved).toEqual([{ itemId: "alien", note: "Fine" }]);
		}),
	),
);

it.effect("a space a keyboard adds after a word is no mistake", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Schema.Struct({ name: Schema.Trimmed.check(Schema.isBetweenLength(1, 40)) }), (input) => input);
			const Form = form(command, (household, { save }) => [household.name("Name"), save("Save")]);
			const play = yield* opened((h) => Form(h, {}));
			yield* play.type(label("Name"), "Home ");
			yield* play.click(button("Save"));
			expect(saved).toEqual([{ name: "Home" }]);
		}),
	),
);

const Plate = Schema.Struct({ also: Schema.NullOr(Schema.String), serving: Schema.NullOr(Serving) });

it.effect("what was typed into a field that has left the screen is not sent, and no answer is an answer", () =>
	played(
		Effect.gen(function* () {
			const { command, saved } = saving(Plate, (input) => input);
			const Form = form(command, (plate, { save }) => [
				plate.serving("How much?", {
					grams: ["Weight", ({ grams }) => grams("Weight")],
					null: "As served",
					portions: ["Portions", ({ portions }) => portions("Portions")],
					share: ["Share", ({ share }) => share("Share", { 0.25: "A quarter", 0.5: "Half", 1: "All" })],
				}),
				plate.serving.value?.kind === "grams" && plate.also("Also"),
				save("Save"),
			]);
			const play = yield* opened((h) => Form(h, { props: { also: "salt" } }));
			yield* play.click(button("Save"));
			yield* play.expect(Locator.text("Pick one")).toExist();
			yield* play.click(radio("Weight"));
			yield* play.type(label("Weight (g)"), "300");
			yield* play.type(label("Also (optional)"), "pepper");
			yield* play.click(radio("As served"));
			yield* play.click(button("Save"));
			expect(saved).toEqual([{ also: "salt", serving: null }]);
		}),
	),
);
