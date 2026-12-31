import { expect, it } from "@effect/vitest";
import { Deferred, Effect, Exit, Layer, Redacted, Schema, Scope } from "effect";
import { Route, Router, UiSchema, type View } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { HtmlLocator } from "effect/ui/html/testing";
import { Toaster, ToasterRelay, ToastProvider } from "effect/ui/kit";
import { Locator, TestHost } from "effect/ui/testing";
import { beforeEach, describe } from "vitest";
import { sendTimes, servePlate } from "#effectui/form/apps/marginalia.ts";
import * as Of from "#effectui/form/apps/schemas.ts";
import { draftsOf } from "#effectui/form/drafts.ts";
import { form } from "#effectui/form/form.ts";
import { button, checkbox, label, opened, radio, saving } from "#effectui/form/opened.ts";
import { Serving } from "#effectui/form/plate.ts";

type Play = Effect.Success<ReturnType<typeof opened>>;
type Content = (h: Html.H<never>) => View.Child<never, any>;
const ID = "7b0f4f0e-7a55-4a3e-9a58-0f1c8f1f3c11";
const same = <T>(input: T) => input;
const played = <A, E, R = never>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" })));
const chosen = (name: string) => HtmlLocator.role("radio", { checked: true, name });

beforeEach(() => localStorage.clear());

const visit = Effect.fnUntraced(function* <E>(content: Content, plays: (play: Play) => Effect.Effect<void, E, TestHost.TestHost>) {
	const drafts = yield* Layer.buildWithScope(draftsOf("ada", localStorage), Scope.makeUnsafe());
	yield* Effect.flatMap(opened(content), plays).pipe(
		Effect.scoped,
		Effect.provide(TestHost.layer({ flush: "queued" }).pipe(Layer.provideMerge(Layer.succeedContext(drafts)))),
	);
});

// Hands `steps` to the form in turn, one per press of Next. Null closes it.
function turning<P>(steps: readonly (P | null)[], draw: (h: Html.H<any>, props: P) => View.Child<any, any>) {
	return Html.component({ message: Schema.Literal("next"), model: Schema.Number, name: "Turning" }).make({
		init: () => 0,
		update: ($) => $.model + 1,
		view: (h, at) => {
			const props = steps[Math.min(at, steps.length - 1)];
			return h.div(props != null && (draw(h, props) as never), h.button.on("click", "next").children("Next"));
		},
	});
}

const settled = Effect.promise(() => new Promise((done) => setTimeout(done, 20)));
const inBrowser = Effect.fnUntraced(function* (content: Content) {
	const Page = Html.component({ message: Schema.Never, model: Schema.Null, name: "Page" }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => ToastProvider(h, { view: (toasts) => h.div(content(h) as never, toasts.viewport(h.div)) }),
	});
	const container = document.body.appendChild(document.createElement("div"));
	yield* Effect.addFinalizer(() => Effect.sync(() => container.remove()));
	yield* Layer.build(BrowserHost.mount(Page as never, {}, container) as Layer.Layer<never>);
	yield* settled;
	const find = (role: "button" | "checkbox" | "combobox" | "radio" | "textbox", name: string) =>
		HtmlLocator.getByRole(container, role, { name }) as unknown as HTMLInputElement;
	const act = (run: () => void) => Effect.andThen(Effect.sync(run), settled);
	return {
		click: (role: "button" | "checkbox" | "radio", name: string) => act(() => HtmlLocator.click(find(role, name))),
		container,
		find,
		type: (name: string, value: string) => act(() => HtmlLocator.type(find("textbox", name), value)),
	};
});

const Row = Schema.Struct({ id: Schema.Number, title: Schema.Trim.check(Schema.isNonEmpty()), version: Schema.Number });
type Row = typeof Row.Type;
const plateProps = {
	eaterId: null,
	left: { calories: 1000, grams: 500, name: "Chili" },
	loggedAt: new Date(0),
	meal: "lunch",
	people: [["ada", "Ada"]],
	potId: ID,
} as const;

describe("what is saved is what stands on screen", () => {
	it.effect("picking Ada and then Me again logs the plate for Me", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Of.ServePlate, same);
				const Form = servePlate(command);
				const play = yield* opened((h) => Form(h, { props: plateProps }));
				yield* play.click(radio("Portions"));
				yield* play.type(HtmlLocator.role("textbox", { name: "Portions" }), "1");
				yield* play.click(radio("Ada"));
				yield* play.click(radio("Me"));
				yield* play.click(button(/this plate$/u as never));
				expect(saved.map(({ eaterId }) => eaterId)).toEqual([null]);
			}),
		),
	);

	it.effect("a plate that will be logged for Me shows Me as picked", () =>
		played(
			Effect.gen(function* () {
				const Form = servePlate(saving(Of.ServePlate, same).command);
				const play = yield* opened((h) => Form(h, { props: plateProps }));
				yield* play.expect(chosen("Me")).toExist();
			}),
		),
	);

	it.effect("an amount picked from the page's amounts shows as picked", () =>
		played(
			Effect.gen(function* () {
				const Form = form(saving(Schema.Struct({ ml: Schema.Int }), same).command, (water, { save }) => [
					water.ml("Glass", [
						[250, "Small"],
						[500, "Large"],
					]),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("Large"));
				yield* play.expect(chosen("Large")).toExist();
			}),
		),
	);

	it.effect("a time somebody else took is not sent once it has left the screen", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Of.SendTimes, same);
				const Form = sendTimes(command);
				const clients = [["ada", "Ada"]] as const;
				const nine = [new Date(1), "Mon 9:00"] as const;
				const ten = [new Date(2), "Mon 10:00"] as const;
				const Host = turning([[nine, ten], [ten]], (h, free) => Form(h, { props: { clientIds: ["ada"], clients, free } }));
				const play = yield* opened((h) => Host(h, {}));
				yield* play.click(checkbox("Mon 9:00"));
				yield* play.click(checkbox("Mon 10:00"));
				yield* play.click(button("Next"));
				yield* play.click(button(/^Send/u as never));
				expect(saved.map(({ times }) => times)).toEqual([[new Date(2)]]);
			}),
		),
	);

	it.effect("ticking one exercise keeps an archived one that the page cannot offer", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ exerciseSlugs: Schema.Array(Schema.String), id: Schema.Number }), same);
				const Form = form(command, (day, { save }) => [
					day.exerciseSlugs("Exercises", [
						["row", "Row"],
						["squat", "Squat"],
					]),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, { props: { exerciseSlugs: ["archived", "row"], id: 1 } }));
				yield* play.click(checkbox("Squat"));
				yield* play.click(button("Save"));
				expect(saved[0]?.exerciseSlugs).toEqual(["archived", "row", "squat"]);
			}),
		),
	);

	it.effect("picking a saved place does not keep the map pin of the old one", () =>
		played(
			Effect.gen(function* () {
				const Trip = Schema.Struct({ id: Schema.Number, place: Schema.Struct({ name: Schema.String, pin: Schema.optionalKey(Schema.String) }) });
				const { command, saved } = saving(Trip, same);
				const Form = form(command, (trip, { button: fills, save }) => [
					trip.place.name("Place"),
					fills("The gym", { sets: { place: { name: "Gym" } } }),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, { props: { id: 1, place: { name: "Home", pin: "52.5,13.4" } } }));
				yield* play.click(button("The gym"));
				yield* play.click(button("Save"));
				expect(saved[0]?.place).toEqual({ name: "Gym" });
			}),
		),
	);

	it.effect("a text shown after a secret in another case is not the word redacted", () =>
		played(
			Effect.gen(function* () {
				const Hook = Schema.Struct({
					auth: Schema.Union([
						Schema.Struct({ kind: Schema.Literal("password"), value: Schema.Redacted(Schema.String) }),
						Schema.Struct({ kind: Schema.Literal("user"), value: Schema.String }),
					]),
				});
				const { command, saved } = saving(Hook, same);
				const Form = form(command, (hook, { save }) => [
					hook.auth("Sign in with", {
						password: ["Password", ({ value }) => value("Secret", { autocomplete: "off" })],
						user: ["User", ({ value }) => value("User name")],
					}),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("Password"));
				yield* play.type(label("Secret"), "hunter2");
				yield* play.click(radio("User"));
				yield* play.click(button("Save"));
				expect(saved.map(({ auth }) => (Redacted.isRedacted(auth.value) ? "secret" : auth.value))).toEqual([""]);
			}),
		),
	);

	it.effect("each drink opens with its own usual amount", () =>
		played(
			Effect.gen(function* () {
				const usual = (ml: number) => Schema.Int.pipe(Schema.withConstructorDefault(Effect.succeed(ml)));
				const Drink = Schema.Struct({
					drink: Schema.Union([
						Schema.Struct({ kind: Schema.Literal("water"), ml: usual(250) }),
						Schema.Struct({ kind: Schema.Literal("espresso"), ml: usual(40) }),
					]),
				});
				const Form = form(saving(Drink, same).command, (log, { save }) => [
					log.drink("Drink", { espresso: ["Espresso", ({ ml }) => ml("Amount")], water: ["Water", ({ ml }) => ml("Amount")] }),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("Water"));
				yield* play.expect(label("Amount")).toHaveValue("250");
			}),
		),
	);
});

describe("a save is never refused in silence and never happens twice", () => {
	it.live("As served, which already looks picked, can be saved", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ serving: Schema.NullOr(Serving) }), same);
				const Form = form(command, (plate, { save }) => [
					plate.serving("How much?", {
						grams: ["Weight", ({ grams }) => grams("Weight")],
						null: "As served",
						portions: ["Portions", ({ portions }) => portions("Portions")],
						share: ["Share", ({ share }) => share("Share", { 0.25: "A quarter", 0.5: "Half", 1: "All" })],
					}),
					save("Save"),
				]);
				const { click } = yield* inBrowser((h) => Form(h, {}));
				yield* click("radio", "As served");
				yield* click("button", "Save");
				expect(saved).toEqual([{ serving: null }]);
			}),
		),
	);

	it.effect("a save that fails after its sheet closed is told to the person", () =>
		played(
			Effect.gen(function* () {
				const answer = yield* Deferred.make<never, { readonly message: string }>();
				const Form = form({ name: "rows.save", payload: Row, run: () => Deferred.await(answer) }, (row, { save }) => [
					row.title("Title"),
					save("Save"),
				]);
				const Host = turning<Row>([{ id: 1, title: "One", version: 1 }, null], (h, props) => Form(h, { props }));
				const play = yield* opened((h) => h.div(ToasterRelay(h, {}), Host(h, {})) as unknown as View.Child<never, never>);
				yield* play.type(label("Title"), "Mine");
				yield* play.click(button("Save"));
				yield* play.click(button("Next"));
				yield* Deferred.fail(answer, { message: "offline" });
				yield* TestHost.settle;
				yield* play.expect(Locator.text("Not saved. Something went wrong. Try again.")).toExist();
			}).pipe(Effect.provide(Toaster.layer)),
		),
	);

	it.effect("a note whose sheet is closed and opened again during the save is not added twice", () =>
		Effect.gen(function* () {
			const answer = yield* Deferred.make<void>();
			const { command, saved } = saving(Schema.Struct({ title: Schema.NonEmptyString }), same);
			const Form = form({ ...command, run: (input) => Effect.tap(command.run(input), () => Deferred.await(answer)) }, (note, { save }) => [
				note.title("Title"),
				save("Add note"),
			]);
			const Host = turning<object>([{}, null, {}], (h) => Form(h, {}));
			yield* visit(
				(h) => Host(h, {}),
				Effect.fnUntraced(function* (play) {
					yield* play.type(label("Title"), "Milk");
					yield* play.click(button("Add note"));
					yield* play.click(button("Next"));
					yield* play.click(button("Next"));
					yield* play.click(button(/note|Saving/u as never));
					yield* Deferred.succeed(answer, undefined);
					yield* TestHost.settle;
				}),
			);
			expect(saved).toEqual([{ title: "Milk" }]);
		}),
	);

	it.live("a check that names something inside a field says so on screen", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const Week = Schema.Struct({ days: Schema.Array(Schema.Literals(["mon", "tue"])), rest: Schema.Boolean }).check(
					Schema.makeFilter(({ days, rest }) => !(rest && days.length > 0) || { issue: "A week of rest has no days", path: ["days", 0] }),
				);
				const { command, saved } = saving(Week, same);
				const Form = form(command, (week, { save }) => [week.days("Days", { mon: "Mon", tue: "Tue" }), week.rest("Rest"), save("Save")]);
				const { click, container } = yield* inBrowser((h) => Form(h, {}));
				yield* click("checkbox", "Mon");
				yield* click("checkbox", "Rest");
				yield* click("button", "Save");
				expect(saved).toEqual([]);
				expect(container.querySelector("form")?.textContent).toContain("A week of rest has no days");
			}),
		),
	);

	it.live("a second tap within the same double tap does not log the glass twice", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ ml: Schema.Int }), same);
				const Form = form(command, (_water, { save }) => [save("Log a glass")]);
				const { find } = yield* inBrowser((h) => Form(h, { props: { ml: 250 } }));
				for (const detail of [1, 2]) {
					find("button", "Log a glass").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail }));
					yield* settled;
				}
				expect(saved).toEqual([{ ml: 250 }]);
			}),
		),
	);

	it.effect("a session with no client picked is not booked", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ clientId: Schema.String, minutes: Schema.Int }), same);
				const Form = form(command, (session, { save }) => [
					session.clientId("Client", [
						["ada", "Ada"],
						["bea", "Bea"],
					]),
					save("Book session"),
				]);
				const play = yield* opened((h) => Form(h, { props: { minutes: 60 } }));
				yield* play.click(button("Book session"));
				expect(saved).toEqual([]);
				yield* play.expect(Locator.text("Pick one")).toExist();
			}),
		),
	);

	it.live("a coach's access that could not be saved can be tried again", () =>
		Effect.scoped(
			Effect.gen(function* () {
				let online = false;
				const saved: string[] = [];
				const Form = form(
					{
						name: "grant",
						payload: Schema.Struct({ food: Schema.Literals(["off", "view"]) }),
						run: ({ food }) => Effect.suspend(() => (online ? Effect.sync(() => saved.push(food)) : Effect.fail({ message: "offline" }))),
					},
					(grant, { autosave }) => [grant.food("Food", { off: "Off", view: "View" }), autosave("Changes save as you make them.")],
				);
				const { click, container } = yield* inBrowser((h) => Form(h, { props: { food: "view" } }));
				yield* click("radio", "Off");
				expect(container.textContent).not.toContain("Changes save as you make them.");
				online = true;
				yield* click("button", "Try again");
				expect(saved).toEqual(["off"]);
			}),
		),
	);
});

describe("typed text is never lost", () => {
	it.effect("a live update that changes another id of the same row leaves the text", () =>
		played(
			Effect.gen(function* () {
				const Note = Schema.Struct({ body: Schema.String, exerciseId: Schema.NullOr(Schema.String), id: Schema.String, version: Schema.Int });
				const Form = form(saving(Note, same).command, (note, { save }) => [note.body("Note"), save("Save")]);
				const Host = turning(
					[
						{ body: "", exerciseId: null, id: "n1", version: 1 },
						{ body: "", exerciseId: "row", id: "n1", version: 2 },
					],
					(h, props) => Form(h, { props }),
				);
				const play = yield* opened((h) => Host(h, {}));
				yield* play.type(label("Note (optional)"), "Knee caves in");
				yield* play.click(button("Next"));
				yield* play.expect(label("Note (optional)")).toHaveValue("Knee caves in");
			}),
		),
	);

	it.effect("a meal that gains an entry while it is being named keeps the name", () =>
		played(
			Effect.gen(function* () {
				const Form = form(saving(Of.SaveMeal, same).command, (meal, { save }) => [meal.name("Name"), save("Save")]);
				const Host = turning([[ID], [ID, ID]], (h, entryIds) => Form(h, { props: { entryIds } }));
				const play = yield* opened((h) => Host(h, {}));
				yield* play.type(label("Name"), "Oats");
				yield* play.click(button("Next"));
				yield* play.expect(label("Name")).toHaveValue("Oats");
			}),
		),
	);

	it.effect("a saved title stays when the page hands in a new list beside the row", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Row, (row) => ({ ...row, version: row.version + 1 }));
				const Form = form(command, (row, { save }, _given: { readonly people: readonly string[] }) => [row.title("Title"), save("Save")]);
				const row = { id: 1, title: "One", version: 1 };
				const Host = turning([["Ada"], ["Ada", "Bea"]], (h, people) => Form(h, { props: { ...row, people } }));
				const play = yield* opened((h) => Host(h, {}));
				yield* play.type(label("Title"), "Mine");
				yield* play.click(button("Save"));
				yield* play.click(button("Next"));
				yield* play.expect(label("Title")).toHaveValue("Mine");
				yield* play.click(button("Save"));
				expect(saved[1]).toEqual({ id: 1, title: "Mine", version: 2 });
			}),
		),
	);

	it.effect("the first note on a row that had none is not wiped by the next save", () =>
		played(
			Effect.gen(function* () {
				const Item = Schema.Struct({ id: Schema.Number, note: Schema.optionalKey(Schema.String), title: Schema.String });
				const { command, saved } = saving(Item, same);
				const Form = form(command, (item, { save }) => [item.title("Title"), item.note("Note"), save("Save")]);
				const play = yield* opened((h) => Form(h, { props: { id: 1, title: "One" } }));
				yield* play.type(label("Note (optional)"), "Bring water");
				yield* play.click(button("Save"));
				yield* play.type(label("Title (optional)"), "Two");
				yield* play.click(button("Save"));
				expect(saved[1]).toEqual({ id: 1, note: "Bring water", title: "Two" });
			}),
		),
	);

	it.effect("a detail taken off a row stays off with the next save", () =>
		played(
			Effect.gen(function* () {
				const Item = Schema.Struct({ id: Schema.Number, price: Schema.optionalKey(Schema.Int), title: Schema.String });
				const { command, saved } = saving(Item, same);
				const Form = form(command, (item, { save }) => [item.title("Title"), item.price("Price"), save("Save")]);
				const play = yield* opened((h) => Form(h, { props: { id: 1, price: 12, title: "One" } }));
				yield* play.type(label("Price (optional)"), "");
				yield* play.click(button("Save"));
				yield* play.type(label("Title (optional)"), "Two");
				yield* play.click(button("Save"));
				expect(saved[1]).toEqual({ id: 1, title: "Two" });
			}),
		),
	);

	it.live("the lines of a longer text survive a changed word", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const { command } = saving(Schema.Struct({ id: Schema.Number, text: Schema.String }), same);
				const Form = form(command, (note, { save }) => [note.text("Text"), save("Save")]);
				const { find } = yield* inBrowser((h) => Form(h, { props: { id: 1, text: "Eggs\nMilk" } }));
				expect(find("textbox", "Text (optional)").value).toBe("Eggs\nMilk");
			}),
		),
	);

	const Plate = Schema.Struct({ also: Schema.String, size: Schema.Literals(["small", "large"]) });
	const plateForm = (command: Parameters<typeof form<(typeof Plate)["fields"], unknown, never, readonly [], object>>[0]) =>
		form(command, (plate, { save }) => [
			plate.size("Size", { large: "Large", small: "Small" }),
			plate.size.value === "large" && plate.also("Also"),
			save("Save"),
		]);

	it.effect("text in a field that a choice opened comes back after a reload", () =>
		Effect.gen(function* () {
			const content = (): Content => {
				const Form = plateForm(saving(Plate, same).command);
				return (h) => Form(h, { props: { also: "" } });
			};
			yield* visit(
				content(),
				Effect.fnUntraced(function* (play) {
					yield* play.click(radio("Large"));
					yield* play.type(label("Also (optional)"), "pepper");
				}),
			);
			yield* visit(content(), (play) => play.expect(label("Also (optional)")).toHaveValue("pepper"));
		}),
	);

	it.effect("text left behind in a hidden field is not sent after a reload either", () =>
		Effect.gen(function* () {
			const { command, saved } = saving(Plate, same);
			const Form = plateForm(command);
			const content: Content = (h) => Form(h, { props: { also: "salt" } });
			yield* visit(
				content,
				Effect.fnUntraced(function* (play) {
					yield* play.click(radio("Large"));
					yield* play.type(label("Also (optional)"), "pepper");
					yield* play.click(radio("Small"));
				}),
			);
			yield* visit(content, (play) => play.click(button("Save")));
			expect(saved).toEqual([{ also: "salt", size: "small" }]);
		}),
	);

	it.effect("a photo chosen before a reload is still on the item", () =>
		Effect.gen(function* () {
			const { command, saved } = saving(Schema.Struct({ photo: Schema.NullOr(Schema.String), title: Schema.String }), same);
			const Form = form(command, (item, { hint, button: fills, save }) => [
				item.title("Title"),
				item.photo.value ? hint("The one you chose") : fills("Add a photo", { sets: { photo: "photo-1" } }),
				save("Save"),
			]);
			const content: Content = (h) => Form(h, { props: { photo: null } });
			yield* visit(
				content,
				Effect.fnUntraced(function* (play) {
					yield* play.type(label("Title (optional)"), "Pottery");
					yield* play.click(button("Add a photo"));
				}),
			);
			yield* visit(content, (play) => play.click(button("Save")));
			expect(saved).toEqual([{ photo: "photo-1", title: "Pottery" }]);
			yield* visit(content, (play) => play.expect(button("Add a photo")).toExist());
		}),
	);

	it.effect("an answer for this week does not go to the next one", () =>
		played(
			Effect.gen(function* () {
				const Journal = Schema.Struct({ day: Schema.String.annotate({ format: "date" }), text: Schema.String });
				const { command, saved } = saving(Journal, same);
				const Form = form(command, (entry, { save }) => [entry.text("Entry"), save("Save")]);
				const Host = turning(["2026-12-30", "2026-12-31"], (h, day) => Form(h, { props: { day } }));
				const play = yield* opened((h) => Host(h, {}));
				yield* play.type(label("Entry (optional)"), "About Wednesday");
				yield* play.click(button("Next"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ day: "2026-12-31", text: "" }]);
			}),
		),
	);
});

describe("if it compiles, it works", () => {
	it.effect("switching a question from one answer to several does not break the page", () =>
		played(
			Effect.gen(function* () {
				const Question = Schema.Struct({
					ask: Schema.Union([
						Schema.Struct({ kind: Schema.Literal("one"), answer: Schema.String }),
						Schema.Struct({ kind: Schema.Literal("several"), answer: Schema.Array(Schema.String) }),
					]),
				});
				const Form = form(saving(Question, same).command, (question, { save }) => [
					question.ask("Kind", { one: ["One", ({ answer }) => answer("Answer")], several: ["Several", ({ answer }) => answer("Answer")] }),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("One"));
				yield* play.type(label("Answer (optional)"), "Yes");
				yield* play.click(radio("Several"));
				yield* play.expect(label("Answer 1")).toHaveValue("");
			}),
		),
	);

	it.effect("a union whose cases differ in two constants asks for each case once", () =>
		played(
			Effect.gen(function* () {
				const Amount = Schema.Struct({
					amount: Schema.Union([
						Schema.Struct({ grams: Schema.Int, kind: Schema.Literal("weight"), unit: Schema.Literal("g") }),
						Schema.Struct({ kind: Schema.Literal("volume"), ml: Schema.Int, unit: Schema.Literal("ml") }),
					]),
				});
				const { command, saved } = saving(Amount, same);
				const Form = form(command, (item, { save }) => [
					item.amount("Amount", { volume: ["Volume", ({ ml }) => ml("Millilitres")], weight: ["Weight", ({ grams }) => grams("Grams")] }),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("Weight"));
				yield* play.type(label("Grams"), "5");
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ amount: { grams: 5, kind: "weight", unit: "g" } }]);
			}),
		),
	);

	it.live("two clients with the same name can both be picked", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ clientKey: Schema.String }), same);
				const Form = form(command, (session, { save }) => [
					session.clientKey("Client", [
						["a1", "Ada"],
						["a2", "Ada"],
					]),
					save("Save"),
				]);
				const { click, container } = yield* inBrowser((h) => Form(h, {}));
				(container.querySelectorAll("input")[1] as HTMLInputElement).click();
				yield* settled;
				yield* click("button", "Save");
				expect(saved).toEqual([{ clientKey: "a2" }]);
			}),
		),
	);

	it.effect("choices whose values are digits in text can be ticked and saved", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ years: Schema.Array(Schema.Literals(["2025", "2026"])) }), same);
				const Form = form(command, (report, { save }) => [report.years("Years", { 2025: "2025", 2026: "2026" }), save("Save")]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(checkbox("2026"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ years: ["2026"] }]);
			}),
		),
	);

	it.effect("an enum is a choice", () =>
		played(
			Effect.gen(function* () {
				const Size = { Large: "large", Small: "small" } as const;
				const { command, saved } = saving(Schema.Struct({ size: Schema.Enum(Size) }), same);
				const Form = form(command, (item, { save }) => [item.size("Size", { large: "Large", small: "Small" }), save("Save")]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("Large"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ size: "large" }]);
			}),
		),
	);

	it.effect("literals that are stored under other words can be picked", () =>
		played(
			Effect.gen(function* () {
				const Level = Schema.Literals(["l", "h"]).transform(["low", "high"]);
				const { command, saved } = saving(Schema.Struct({ level: Level }), same);
				const Form = form(command, (item, { save }) => [item.level("Level", { high: "High", low: "Low" }), save("Save")]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("High"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ level: "high" }]);
			}),
		),
	);
});

const TextOrNumber = saving(Schema.Struct({ size: Schema.Union([Schema.Finite, Schema.String]) }), same).command;
// @ts-expect-error A field that takes text or a number has no box of its own.
export const textOrNumber = () => form(TextOrNumber, (item) => [item.size("Size")]);

describe("autosave", () => {
	it.effect("two taps while a save runs both reach the server", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Of.Grants, same);
				const gate = yield* Deferred.make<void>();
				const Form = form(
					{ ...command, run: (input) => Effect.tap(command.run(input), () => Deferred.await(gate)) },
					(grant, { autosave, button: fills }) => [
						grant.food("Food", { manage: "Manage", off: "Off", view: "View" }),
						fills("Water too", { sets: { water: "view" } }),
						fills("Body too", { sets: { body: "view" } }),
						autosave("Saves by itself"),
					],
				);
				const off = { body: "off", food: "off", training: "off", water: "off" } as const;
				const play = yield* opened((h) => Form(h, { props: off }));
				yield* play.click(radio("View"));
				yield* play.click(button("Water too"));
				yield* play.click(button("Body too"));
				yield* Deferred.succeed(gate, undefined);
				yield* TestHost.settle;
				expect(saved.at(-1)).toEqual({ ...off, body: "view", food: "view", water: "view" });
			}),
		),
	);

	it.effect("a pick in a form that saves by itself is saved, with what was typed before it", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ id: Schema.Number, ml: Schema.Int, note: Schema.String }), same);
				const Form = form(command, (water, { autosave, button: fills }) => [
					water.note("Note"),
					water.ml("Amount"),
					fills("A glass", { sets: { ml: 250 } }),
					autosave("Saves by itself"),
				]);
				const play = yield* opened((h) => Form(h, { props: { id: 1, ml: 100, note: "" } }));
				yield* play.type(label("Note (optional)"), "Cold");
				yield* play.click(button("A glass"));
				expect(saved.at(-1)).toEqual({ id: 1, ml: 250, note: "Cold" });
			}),
		),
	);
});

describe("filling other fields", () => {
	const Portion = Schema.Struct({
		amount: Schema.Int,
		quantity: Schema.Union([
			Schema.Struct({ amount: Schema.Int, kind: Schema.Literal("about"), most: Schema.NullOr(Schema.Int) }),
			Schema.Struct({ amount: Schema.Int, kind: Schema.Literal("exact") }),
		]),
	});

	it.effect("a field in a case fills its neighbour in that case, not one of the same name outside", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Portion, same);
				const Form = form(command, (portion, { save }) => [
					portion.amount("Packs"),
					portion.quantity("How sure?", {
						about: ["About", ({ amount, most }) => [amount("Grams", { sets: (grams) => ({ most: grams * 2 }) }), most("At most")]],
						exact: ["Exact", ({ amount }) => amount("Grams")],
					}),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, { props: { amount: 1 } }));
				yield* play.click(radio("About"));
				yield* play.type(label("Grams"), "100");
				yield* play.expect(label("At most (optional)")).toHaveValue("200");
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ amount: 1, quantity: { amount: 100, kind: "about", most: 200 } }]);
			}),
		),
	);

	it.effect("emptying a field empties what it had filled", () =>
		played(
			Effect.gen(function* () {
				const Food = Schema.Struct({ grams: Schema.NullOr(Schema.Int), kcal: Schema.NullOr(Schema.Int) });
				const { command, saved } = saving(Food, same);
				const Form = form(command, (food, { save }) => [
					food.grams("Grams", { sets: (grams) => ({ kcal: grams === null ? null : grams * 4 }) }),
					food.kcal("Calories"),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.type(label("Grams (optional)"), "100");
				yield* play.type(label("Grams (optional)"), "");
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ grams: null, kcal: null }]);
			}),
		),
	);

	it.effect("a refusal beside the email goes when a pick replaces the email", () =>
		played(
			Effect.gen(function* () {
				const Form = form(
					{
						name: "invite",
						payload: Schema.Struct({ email: Schema.NonEmptyString }),
						run: () => Effect.fail({ _tag: "Taken", field: "email", message: "Already invited" }),
					},
					(person, { button: fills, save }) => [person.email("Email"), fills("Bea", { sets: { email: "bea@b.test" } }), save("Invite")],
				);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.type(label("Email"), "ada@b.test");
				yield* play.click(button("Invite"));
				yield* play.click(button("Bea"));
				yield* play.expect(label("Email")).toHaveAttribute("aria-invalid", "false");
			}),
		),
	);

	it.effect("what a pick filled in is not written into the browser's history", () => {
		const At = Route.union({ Away: Route.make("/away"), Home: Route.make("/") });
		const Message = UiSchema.TaggedEnum({ Changed: { route: At } });
		const history = Router.memoryHistory("/");
		return played(
			Effect.gen(function* () {
				const Form = form(saving(Schema.Struct({ note: Schema.String }), same).command, (rating, { button: fills, save }) => [
					rating.note("Your note"),
					fills("Scary", { sets: { note: "Too scary for me" } }),
					save("Save"),
				]);
				const App = Html.component({ message: Message, model: Schema.Struct({ route: At }), name: "App" }).make({
					init: () => ({ route: At.Home() }),
					subscriptions: ({ model }) => [Router.subscription(At, model.route, (route) => Message.Changed({ route }))],
					update: { Changed: ($, { route }) => $.set({ route }) },
					view: (h, { route }) => h.div(route._tag === "Home" ? Form(h, {}) : h.p("Elsewhere")),
				});
				const play = yield* opened((h) => App(h, {}));
				yield* play.click(button("Scary"));
				const router = yield* Router.Router;
				yield* router.push(At.Away());
				yield* play.expect(Locator.text("Elsewhere")).toExist();
				history.go(-1);
				expect(JSON.stringify(history.current().state)).not.toContain("scary");
			}).pipe(Effect.provide(Router.memory({ history, routes: At }))),
		);
	});
});

describe("rarer days", () => {
	const One = Schema.NullOr(Schema.Struct({ kind: Schema.Literal("gps"), lat: Schema.Finite }));
	const Opt = Schema.Struct({
		one: Schema.optional(Schema.Literal("yes")),
		many: Schema.optional(Schema.Literals(["a", "b"])),
		when: Schema.optional(Schema.Date),
		n: Schema.optional(Schema.Int),
	});
	it.effect("a weight typed while somebody else changes the kind of the row is kept", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ id: Schema.Number, serving: Serving }), same);
				const Form = form(command, (plate, { save }) => [
					plate.serving("By", {
						grams: ["Weight", ({ grams }) => grams("Weight")],
						portions: ["Portions", ({ portions }) => portions("Portions")],
						share: ["Share", ({ share }) => share("Share", { 0.25: "A quarter", 0.5: "Half", 1: "All" })],
					}),
					save("Save"),
				]);
				const Host = turning<typeof Serving.Type>(
					[
						{ grams: 1, kind: "grams" },
						{ kind: "share", share: 0.5 },
					],
					(h, serving) => Form(h, { props: { id: 1, serving } }),
				);
				const play = yield* opened((h) => Host(h, {}));
				yield* play.type(HtmlLocator.role("textbox", { name: "Weight (g)" }), "300");
				yield* play.click(button("Next"));
				yield* play.click(button("Save"));
				expect(saved[0]?.serving).toEqual({ grams: 300, kind: "grams" });
			}),
		),
	);
	it.live("a save that crashes says so and leaves the page standing", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const Form = form({ name: "c", payload: Row, run: () => Effect.die(new Error("bug")) }, (row, { save }) => [
					row.title("Title"),
					save("Save"),
				]);
				const { click, container } = yield* inBrowser((h) => Form(h, { props: { id: 1, title: "One", version: 1 } }));
				yield* click("button", "Save");
				expect(container.textContent).toContain("Something went wrong");
			}),
		),
	);
	it.effect("two fields filled by one event are both filled", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ a: Schema.String, b: Schema.String }), same);
				const Two = Html.component({
					events: UiSchema.TaggedEnum({ A: {}, B: {} }),
					message: Schema.Literal("go"),
					model: Schema.Null,
					name: "Two",
				}).make({
					init: () => null,
					update: ($) => $.emit({ _tag: "A" }).emit({ _tag: "B" }),
					view: (h) => h.button.attr("type", "button").on("click", "go").children("Both"),
				});
				const Form = form(command, (row, { h, save, set }) => [
					row.a("A"),
					row.b("B"),
					Two(h, { onEmit: { A: () => set({ a: "1" }), B: () => set({ b: "2" }) } }),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(button("Both"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ a: "1", b: "2" }]);
			}),
		),
	);
	it.effect("a choice between one case and nothing is drawn", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ at: One }), same);
				const Form = form(command, (row, { save }) => [row.at("At", { gps: ["GPS", ({ lat }) => lat("Lat")], null: "Nowhere" }), save("Save")]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("GPS"));
				yield* play.type(label("Lat"), "1");
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ at: { kind: "gps", lat: 1 } }]);
			}),
		),
	);
	it.effect("a single optional word can be picked", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Opt, same);
				const Form = form(command, (row, { save }) => [
					row.one("One", { null: "No", yes: "Yes" }),
					row.many("Many", { a: "A", b: "B", null: "Neither" }),
					row.when("When", { zone: "UTC" }),
					row.n("N"),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(button("Save"));
				yield* play.click(radio("A"));
				yield* play.click(radio("Yes"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([{}, { many: "a", one: "yes" }]);
			}),
		),
	);
	it.effect("Me picked over Ada comes back after a reload", () =>
		Effect.gen(function* () {
			const { command, saved } = saving(Schema.Struct({ id: Schema.Number, who: Schema.NullOr(Schema.String) }), same);
			const Form = form(command, (row, { save }) => [
				row.who("Who", [
					[null, "Me"],
					["ada", "Ada"],
				]),
				save("Save"),
			]);
			const content: Content = (h) => Form(h, { props: { id: 1, who: "ada" } });
			yield* visit(content, (play) => play.click(radio("Me")));
			yield* visit(content, (play) => play.click(button("Save")));
			expect(saved).toEqual([{ id: 1, who: null }]);
		}),
	);
	it.effect("unions inside a union inside a group, with branded values", () =>
		played(
			Effect.gen(function* () {
				const Inner = Schema.Union([
					Schema.Struct({ kind: Schema.Literal("fixed"), n: Schema.Int.pipe(Schema.brand("N")) }),
					Schema.Struct({ kind: Schema.Literal("free"), why: Schema.String.pipe(Schema.brand("Why")) }),
				]);
				const Deep = Schema.Struct({
					box: Schema.Struct({
						rule: Schema.NullOr(
							Schema.Union([Schema.Struct({ kind: Schema.Literal("one"), price: Inner }), Schema.Struct({ kind: Schema.Literal("none") })]),
						),
					}),
				});
				const { command, saved } = saving(Deep, same);
				const Form = form(command, (deep, { save }) => [
					deep.box.rule("Rule", {
						null: "Any",
						none: ["None", () => null],
						one: ["One", ({ price }) => price("Price", { fixed: ["Fixed", ({ n }) => n("N")], free: ["Free", ({ why }) => why("Why")] })],
					}),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, {}));
				yield* play.click(radio("One"));
				yield* play.click(radio("Fixed"));
				yield* play.type(label("N"), "7");
				yield* play.click(button("Save"));
				yield* play.click(radio("One"));
				yield* play.click(radio("Free"));
				yield* play.type(label("Why (optional)"), "x");
				yield* play.click(button("Save"));
				yield* play.click(radio("Any"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([
					{ box: { rule: { kind: "one", price: { kind: "fixed", n: 7 } } } },
					{ box: { rule: { kind: "one", price: { kind: "free", why: "x" } } } },
					{ box: { rule: null } },
				]);
			}),
		),
	);
});

describe("what held before any fix", () => {
	it.effect("a page that draws again with the same row keeps the text", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Row, same);
				const Form = form(command, (row, { save }) => [row.title("Title"), save("Save")]);
				const Host = turning([0, 1, 2], (h) => Form(h, { props: { id: 1, title: "One", version: 1 } }));
				const play = yield* opened((h) => Host(h, {}));
				yield* play.type(label("Title"), "Mine");
				yield* play.click(button("Next"));
				yield* play.click(button("Next"));
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ id: 1, title: "Mine", version: 1 }]);
			}),
		),
	);
	it.live("autosave with a wrong field beside a good one says so, and saves both once it is right", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ id: Schema.Number, ml: Schema.Int, mood: Schema.Literals(["good", "bad"]) }), same);
				const Form = form(command, (row, { autosave }) => [row.ml("Amount"), row.mood("Mood", { bad: "Bad", good: "Good" }), autosave("Auto")]);
				const { click, container, type } = yield* inBrowser((h) => Form(h, { props: { id: 1, ml: 1, mood: "good" } }));
				yield* type("Amount", "x");
				yield* click("radio", "Bad");
				expect(saved).toEqual([]);
				expect(container.querySelector("form")?.textContent).toContain("Enter a number");
				yield* type("Amount", "5");
				expect(saved).toEqual([{ id: 1, ml: 5, mood: "bad" }]);
				expect(container.textContent).not.toContain("Not saved");
			}),
		),
	);
	it.effect("an unknown current value goes out as it came, and long lists are a select", () =>
		played(
			Effect.gen(function* () {
				const { command, saved } = saving(Schema.Struct({ country: Schema.String, id: Schema.Number, who: Schema.String }), same);
				const Form = form(command, (row, { save }) => [
					row.country(
						"Country",
						Array.from({ length: 9 }, (_, at) => [`c${at}`, `C ${at}`] as const),
					),
					row.who("Who", []),
					save("Save"),
				]);
				const play = yield* opened((h) => Form(h, { props: { country: "gone", id: 1, who: "left" } }));
				yield* play.expect(label("Country")).toHaveValue("-1");
				yield* play.click(button("Save"));
				expect(saved).toEqual([{ country: "gone", id: 1, who: "left" }]);
				yield* play.change(label("Country"), { value: "3" });
				yield* play.expect(label("Country")).toHaveValue("3");
				yield* play.click(button("Save"));
				expect(saved[1]).toEqual({ country: "c3", id: 1, who: "left" });
			}),
		),
	);
	it.effect("signing out during a save leaves nothing behind", () =>
		Effect.gen(function* () {
			const gate = yield* Deferred.make<void>();
			const { command } = saving(Row, same);
			const Form = form({ ...command, run: (input) => Effect.tap(command.run(input), () => Deferred.await(gate)) }, (row, { save }) => [
				row.title("Title"),
				save("Save"),
			]);
			const session = Scope.makeUnsafe();
			const drafts = yield* Layer.buildWithScope(draftsOf("ada", localStorage), session);
			yield* Effect.flatMap(
				opened((h) => Form(h, { props: { id: 1, title: "One", version: 1 } })),
				Effect.fnUntraced(function* (play) {
					yield* play.type(label("Title"), "Mine");
					yield* play.click(button("Save"));
					yield* play.type(label("Title"), "Mine too");
				}),
			).pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" }).pipe(Layer.provideMerge(Layer.succeedContext(drafts)))));
			yield* Scope.close(session, Exit.void);
			yield* Deferred.succeed(gate, undefined);
			yield* Effect.yieldNow;
			yield* Effect.yieldNow;
			expect(localStorage.length).toBe(0);
		}),
	);
	it.live("one field shown twice is one field", () =>
		Effect.scoped(
			Effect.gen(function* () {
				const { command, saved } = saving(Row, same);
				const Form = form(command, (row, { save }) => [row.title("Title"), row.title("Again"), save("Save")]);
				const { click, container } = yield* inBrowser((h) => Form(h, { props: { id: 1, title: "One", version: 1 } }));
				const boxes = container.querySelectorAll("input");
				HtmlLocator.type(boxes[1] as HTMLInputElement, "Mine");
				yield* settled;
				expect(boxes[0]?.value).toBe("Mine");
				yield* click("button", "Save");
				expect(saved[0]?.title).toBe("Mine");
			}),
		),
	);
});
