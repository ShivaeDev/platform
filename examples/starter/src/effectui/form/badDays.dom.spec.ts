import { expect, it } from "@effect/vitest";
import { Deferred, Effect, Layer, Schema } from "effect";
import { Router } from "effect/ui";
import { Html } from "effect/ui/html";
import { Locator, TestHost } from "effect/ui/testing";
import { form } from "#effectui/form/form.ts";
import { button, label, opened } from "#effectui/form/opened.ts";
import { AppRoute } from "#effectui/routes.ts";

const played = <A, E, R>(effect: Effect.Effect<A, E, R>) => effect.pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" })));

const Row = Schema.Struct({ id: Schema.Number, title: Schema.Trim.check(Schema.isNonEmpty()), version: Schema.Number });
type Row = typeof Row.Type;

// A server that answers when the story lets it.
function server() {
	const asked: Row[] = [];
	const done: Row[] = [];
	const answers = Effect.runSync(Deferred.make<Row, { message: string }>());
	const command = {
		name: "rows.save",
		payload: Row,
		run: (input: Row) =>
			Effect.sync(() => asked.push(input)).pipe(
				Effect.andThen(Deferred.await(answers)),
				Effect.tap(() => Effect.sync(() => done.push(input))),
			),
	};
	return { answers, asked, command, done };
}

// A page that hands each of `rows` to the same form in turn.
function turning(command: ReturnType<typeof server>["command"], rows: readonly (Row | null)[]) {
	const Form = form(command, (row, { hint, dirty, save }) => [row.title("Title"), save("Save"), hint(dirty ? "Unsaved" : "Saved")]);
	return Html.component({ message: Schema.Literal("next"), model: Schema.Number, name: "Turning" }).make({
		init: () => 0,
		update: ($) => $.model + 1,
		view: (h, at) => {
			const row = rows[at];
			return h.div(row != null && Form(h, { props: row }), h.button.on("click", "next").children("Next"));
		},
	});
}
const row = (id: number, title: string, version = 1): Row => ({ id, title, version });

it.effect("text typed for one record never reaches the next one", () =>
	played(
		Effect.gen(function* () {
			const { asked, command } = server();
			const Host = turning(command, [row(1, "One"), row(2, "Two")]);
			const play = yield* opened((h) => Host(h, {}));
			yield* play.type(label("Title"), "Mine");
			yield* play.click(button("Next"));
			yield* play.click(button("Save"));
			expect(asked).toEqual([row(2, "Two")]);
		}),
	),
);

it.effect("a row that arrives between two words does not eat the space", () =>
	played(
		Effect.gen(function* () {
			const Host = turning(server().command, [row(1, "Buy"), row(1, "Buy", 2)]);
			const play = yield* opened((h) => Host(h, {}));
			yield* play.type(label("Title"), "Buy ");
			yield* play.click(button("Next"));
			yield* play.expect(label("Title")).toHaveValue("Buy ");
		}),
	),
);

it.effect("a save goes on when its form closes", () =>
	played(
		Effect.gen(function* () {
			const { answers, command, done } = server();
			const Host = turning(command, [row(1, "One"), null]);
			const play = yield* opened((h) => Host(h, {}));
			yield* play.type(label("Title"), "Mine");
			yield* play.click(button("Save"));
			yield* play.click(button("Next"));
			yield* Deferred.succeed(answers, row(1, "Mine", 2));
			yield* Effect.yieldNow;
			yield* Effect.yieldNow;
			expect(done).toEqual([row(1, "Mine")]);
		}),
	),
);

it.effect("a second save before the saved row arrives builds on the first", () =>
	played(
		Effect.gen(function* () {
			const { answers, asked, command } = server();
			yield* Deferred.succeed(answers, row(1, "Mine", 2));
			const Host = turning(command, [row(1, "One")]);
			const play = yield* opened((h) => Host(h, {}));
			yield* play.type(label("Title"), "Mine");
			yield* play.click(button("Save"));
			yield* play.type(label("Title"), "Mine too");
			yield* play.click(button("Save"));
			expect(asked).toEqual([row(1, "Mine"), row(1, "Mine too", 2)]);
		}),
	),
);

it.effect("a form that was left during a save is not stuck in it after Back", () => {
	const history = Router.memoryHistory("/notes/1");
	return Effect.gen(function* () {
		const { command } = server();
		const Form = form(command, (at, { save }) => [at.title("Title"), save("Save")]);
		const Pages = Html.component({ message: AppRoute, model: AppRoute, name: "Pages", props: Schema.Struct({ route: AppRoute }) }).make({
			init: ($) => $.props.route,
			subscriptions: ({ model }) => [Router.subscription(AppRoute, model, (route) => route)],
			update: (_$, route) => route,
			view: (h, route) => h.div(route._tag === "Note" ? Form(h, { props: row(1, "One") }) : h.p("Elsewhere")),
		});
		const play = yield* opened((h) => Pages(h, { props: { route: AppRoute.Note({ params: { noteId: 1 } }) } }));
		yield* play.type(label("Title"), "Mine");
		yield* play.click(button("Save"));
		const router = yield* Router.Router;
		yield* router.push(AppRoute.Notes());
		yield* play.expect(Locator.text("Elsewhere")).toExist();
		yield* router.back;
		yield* play.expect(button("Save")).toExist();
	}).pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" }).pipe(Layer.provideMerge(Router.memory({ history, routes: AppRoute })))));
});
