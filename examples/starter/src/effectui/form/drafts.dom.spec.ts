import { expect, it } from "@effect/vitest";
import { Deferred, Effect, Exit, Layer, Schema, Scope } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Locator, TestHost } from "effect/ui/testing";
import { beforeEach } from "vitest";
import { draftsOf } from "#effectui/form/drafts.ts";
import { type Exercise, NewExercise, newExercise } from "#effectui/form/exercises.ts";
import { form } from "#effectui/form/form.ts";
import { button, label, radio, opened } from "#effectui/form/opened.ts";

type Play = Effect.Success<ReturnType<typeof opened>>;
type Content = (h: Html.H<never>) => View.Child<never, any>;

beforeEach(() => localStorage.clear());

// One page load. A reload runs no finalizer, so the session's scope stays open unless the person signs out.
const visit = Effect.fnUntraced(function* <E>(content: Content, plays: (play: Play) => Effect.Effect<void, E>, person = "ada", signsOut = false) {
	const session = Scope.makeUnsafe();
	const drafts = yield* Layer.buildWithScope(draftsOf(person, localStorage), session);
	yield* Effect.flatMap(opened(content), plays).pipe(
		Effect.scoped,
		Effect.provide(TestHost.layer({ flush: "queued" }).pipe(Layer.provideMerge(Layer.succeedContext(drafts)))),
	);
	if (signsOut) {
		yield* Scope.close(session, Exit.void);
	}
});

const Row = Schema.Struct({ body: Schema.String, id: Schema.Number, title: Schema.Trim.check(Schema.isNonEmpty()), version: Schema.Number });
type Row = typeof Row.Type;
class Offline extends Schema.TaggedError<Offline>()("Offline", { message: Schema.String }) {}
const offline = new Offline({ message: "No connection" });
const row = (id: number, title: string, more: Partial<Row> = {}): Row => ({ body: "", id, title, version: 1, ...more });

function rows(run: (input: Row) => Effect.Effect<Row, Offline>) {
	const command = { name: "rows.save", payload: Row, run };
	return form(command, (at, { save }) => [at.title("Title"), at.body("Body"), save("Save")]);
}
const never = rows(() => Effect.never);

it.effect("an exercise whose answer was lost keeps its id over a reload, and the next one gets its own", () =>
	Effect.gen(function* () {
		const sent: (typeof NewExercise.Type)[] = [];
		let online = false;
		const Form = newExercise({
			name: "training.createExercise",
			payload: NewExercise,
			run: (input) =>
				Effect.suspend(() => {
					sent.push(input);
					return online ? Effect.succeed<Exercise>({ ...input, version: 1 }) : (Effect.fail(offline) as never);
				}),
		});
		yield* visit(
			(h) => Form(h, {}),
			Effect.fnUntraced(function* (play) {
				yield* play.type(label("Name"), "Row");
				yield* play.click(radio("Time"));
				yield* play.click(button("Save exercise"));
				yield* play.click(button("Save exercise"));
			}),
		);
		online = true;
		yield* visit(
			(h) => Form(h, {}),
			Effect.fnUntraced(function* (play) {
				yield* play.expect(label("Name")).toHaveValue("Row");
				yield* play.expect(Locator.text("This is your text from before.")).toExist();
				yield* play.click(button("Save exercise"));
				yield* play.expect(label("Name")).toHaveValue("");
				yield* play.type(label("Name"), "Squat");
				yield* play.click(button("Save exercise"));
			}),
		);
		expect(sent.map(({ name, tracks }) => [name, tracks])).toEqual([
			["Row", "time"],
			["Row", "time"],
			["Row", "time"],
			["Squat", "weight_reps"],
		]);
		expect(new Set(sent.slice(0, 3).map(({ id }) => id)).size).toBe(1);
		expect(sent[3]?.id).not.toBe(sent[0]?.id);
		expect(localStorage.length).toBe(0);
	}),
);

it.effect("typed text comes back over a newer row, says so, and Start over shows the row", () =>
	Effect.gen(function* () {
		yield* visit(
			(h) => never(h, { props: row(1, "One") }),
			(play) => play.type(label("Title"), "Mine"),
		);
		yield* visit(
			(h) => never(h, { props: row(1, "One", { body: "Theirs", version: 2 }) }),
			Effect.fnUntraced(function* (play) {
				yield* play.expect(label("Title")).toHaveValue("Mine");
				yield* play.expect(label("Body (optional)")).toHaveValue("Theirs");
				yield* play.expect(Locator.text("This is your text from before.")).toExist();
				yield* play.click(button("Start over"));
				yield* play.expect(label("Title")).toHaveValue("One");
				yield* play.expect(Locator.text("This is your text from before.")).toBeAbsent();
			}),
		);
		expect(localStorage.length).toBe(0);
	}),
);

it.effect("a draft stays with its record and its person", () =>
	Effect.gen(function* () {
		const holds = (title: string) => (play: Play) => play.expect(label("Title")).toHaveValue(title);
		const first: Content = (h) => never(h, { props: row(1, "One") });
		yield* visit(first, (play) => play.type(label("Title"), "Mine"));
		yield* visit((h) => never(h, { props: row(2, "Two") }), holds("Two"));
		yield* visit(first, holds("Mine"));
		yield* visit(first, holds("One"), "bob");
		yield* visit(first, holds("One"));
		yield* visit(first, (play) => play.type(label("Title"), "Mine"), "ada", true);
		expect(localStorage.length).toBe(0);
	}),
);

it.effect("a save that ends after its form closed takes its draft along, and a refused one leaves it", () =>
	Effect.gen(function* () {
		const answers = [Deferred.makeUnsafe<Row, Offline>(), Deferred.makeUnsafe<Row, Offline>()] as const;
		let asked = 0;
		const Form = rows(() => Deferred.await(answers[asked++ === 0 ? 0 : 1]));
		const content: Content = (h) => Form(h, { props: row(1, "One") });
		const saves = Effect.fnUntraced(function* (play: Play) {
			yield* play.type(label("Title"), "Mine");
			yield* play.click(button("Save"));
		});
		yield* visit(content, saves);
		yield* Deferred.fail(answers[0], offline);
		yield* Effect.yieldNow;
		expect(localStorage.length).toBe(1);
		yield* visit(content, saves);
		yield* Deferred.succeed(answers[1], row(1, "Mine", { version: 2 }));
		yield* Effect.yieldNow;
		expect(localStorage.length).toBe(0);
	}),
);

it.effect("a payload that changed since costs the changed field and nothing else", () =>
	Effect.gen(function* () {
		const saves = <P extends Schema.Top>(payload: P) => ({ name: "days.save", payload, run: (input: P["Type"]) => Effect.succeed(input) });
		const Old = form(
			saves(Schema.Struct({ gone: Schema.String, mood: Schema.String, name: Schema.String, sets: Schema.String })),
			(day, { save }) => [day.name("Name"), day.mood("Mood"), day.sets("Sets"), day.gone("Gone"), save("Save")],
		);
		const New = form(
			saves(Schema.Struct({ mood: Schema.Literals(["good", "bad"]), name: Schema.String, sets: Schema.Array(Schema.Int) })),
			(day, { save }) => [day.name("Name"), day.mood("Mood", { bad: "Bad", good: "Good" }), day.sets("Sets"), save("Save")],
		);
		yield* visit(
			(h) => Old(h, {}),
			Effect.fnUntraced(function* (play) {
				yield* play.type(label("Name (optional)"), "Legs");
				yield* play.type(label("Mood (optional)"), "fine");
				yield* play.type(label("Sets (optional)"), "3");
				yield* play.type(label("Gone (optional)"), "x");
			}),
		);
		yield* visit(
			(h) => New(h, {}),
			Effect.fnUntraced(function* (play) {
				yield* play.expect(label("Name (optional)")).toHaveValue("Legs");
				yield* play.expect(label("Sets 1")).toHaveValue("");
				expect(document.querySelector("input:checked")).toBeNull();
			}),
		);
	}),
);

it.effect("a password is never stored, by its type or by its name", () =>
	Effect.gen(function* () {
		const Account = Schema.Struct({ accessToken: Schema.String, email: Schema.String, password: Schema.Redacted(Schema.String) });
		const Form = form({ name: "sign", payload: Account, run: () => Effect.never }, (at, { save }) => [
			at.email("Email"),
			at.password("Password", { autocomplete: "off" }),
			at.accessToken("Token"),
			save("Save"),
		]);
		yield* visit(
			(h) => Form(h, {}),
			Effect.fnUntraced(function* (play) {
				yield* play.type(label("Email (optional)"), "a@b.test");
				yield* play.type(label("Password"), "hunter2");
				yield* play.type(label("Token (optional)"), "hunter3");
			}),
		);
		expect(JSON.stringify(localStorage)).toContain("a@b.test");
		expect(JSON.stringify(localStorage)).not.toContain("hunter");
	}),
);

it.effect("two forms of one record on a page keep their own fields", () =>
	Effect.gen(function* () {
		const command = { name: "rows.save", payload: Row, run: (input: Row) => Effect.succeed(input) };
		const Title = form(command, (at, { save }) => [at.title("Title"), save("Save title")]);
		const Body = form(command, (at, { save }) => [at.body("Body"), save("Save body")]);
		const Both = Html.component({ message: Schema.Never, model: Schema.Null, name: "Both" }).make({
			init: () => null,
			update: ($) => $.model,
			view: (h) => h.div(Title(h, { key: "title", props: row(1, "One") }), Body(h, { key: "body", props: row(1, "One") })),
		});
		const both: Content = (h) => Both(h, {});
		yield* visit(
			both,
			Effect.fnUntraced(function* (play) {
				yield* play.type(label("Title"), "Mine");
				yield* play.type(label("Body (optional)"), "Long");
			}),
		);
		yield* visit(
			both,
			Effect.fnUntraced(function* (play) {
				yield* play.expect(label("Title")).toHaveValue("Mine");
				yield* play.expect(label("Body (optional)")).toHaveValue("Long");
				yield* play.click(button("Save title"));
			}),
		);
		yield* visit(
			both,
			Effect.fnUntraced(function* (play) {
				yield* play.expect(label("Title")).toHaveValue("One");
				yield* play.expect(label("Body (optional)")).toHaveValue("Long");
			}),
		);
	}),
);

it.effect("a form that is handed no id is told apart by its key, on a switch and in its draft", () =>
	Effect.gen(function* () {
		const Asking = Schema.Struct({ body: Schema.String, place: Schema.Literals(["morning", "evening"]) });
		const Form = form({ name: "checkIns.ask", payload: Asking, run: () => Effect.never }, (at, { save }) => [at.body("Question"), save("Ask")]);
		const Host = Html.component({ message: Schema.Literal("next"), model: Schema.Literals(["morning", "evening"]), name: "Host" }).make({
			init: () => "morning",
			update: () => "evening",
			view: (h, place) => h.div(Form(h, { key: place, props: { place } }), h.button.on("click", "next").children("Next")),
		});
		yield* visit(
			(h) => Host(h, {}),
			Effect.fnUntraced(function* (play) {
				yield* play.type(label("Question (optional)"), "Slept well?");
				yield* play.click(button("Next"));
				yield* play.expect(label("Question (optional)")).toHaveValue("");
			}),
		);
		yield* visit(
			(h) => Host(h, {}),
			Effect.fnUntraced(function* (play) {
				yield* play.expect(label("Question (optional)")).toHaveValue("Slept well?");
				yield* play.click(button("Next"));
				yield* play.expect(label("Question (optional)")).toHaveValue("");
			}),
		);
	}),
);
