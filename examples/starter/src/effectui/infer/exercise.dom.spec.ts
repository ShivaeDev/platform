import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { ToastProvider } from "effect/ui/kit";
import { Locator, TestHost } from "effect/ui/testing";
import { type Exercise, NewExercise, newExercise } from "#effectui/infer/exercises.ts";

const ID = "7b0f4f0e-7a55-4a3e-9a58-0f1c8f1f3c11";

it.effect("saves what the schema says", () =>
	Effect.gen(function* () {
		const saved: unknown[] = [];
		const Form = newExercise(
			{
				name: "exercises.create",
				payload: NewExercise,
				run: (input) =>
					Effect.sync(() => {
						saved.push(input);
						return { ...input, version: 1 } as Exercise;
					}),
			},
			() => ID,
		);
		const Page = Html.component({ message: Schema.Never, model: Schema.Null, name: "Page" }).make({
			init: () => null,
			update: ($) => $.model,
			view: (h) => ToastProvider(h, { view: (toasts) => h.div(Form(h, {}), toasts.viewport(h.div)) }),
		});
		const play = yield* HtmlPlay.make(Page, {});
		const name = HtmlLocator.label("Name");
		const rest = HtmlLocator.label("Rest (seconds)");
		yield* play.type(rest, "5");
		yield* play.click(HtmlLocator.role("button", { name: "Save exercise" }));
		yield* play.expect(Locator.text("Enter 10 to 600 seconds")).toExist();
		expect(saved).toEqual([]);
		yield* play.type(name, " Row ");
		yield* play.type(rest, "90");
		yield* play.click(HtmlLocator.role("button", { name: "Time" }));
		yield* play.click(HtmlLocator.label("Per side"));
		yield* play.click(HtmlLocator.role("button", { name: "Save exercise" }));
		expect(saved).toEqual([{ catalogSlug: null, id: ID, load: "external", name: "Row", perSide: true, restSeconds: 90, tracks: "time" }]);
		yield* play.expect(name).toHaveValue("");
	}).pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" }))),
);
