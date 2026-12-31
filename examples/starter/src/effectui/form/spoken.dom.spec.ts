import { expect, it } from "@effect/vitest";
import { Effect, Layer, Schema } from "effect";
import type { View } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { HtmlLocator } from "effect/ui/html/testing";
import { ToastProvider } from "effect/ui/kit";
import { type Exercise, NewExercise, newExercise } from "#effectui/form/exercises.ts";
import { form } from "#effectui/form/form.ts";
import { saving } from "#effectui/form/opened.ts";
import { Rating, ratingForm } from "#effectui/form/rating.ts";
import { goalForm, Settings } from "#effectui/form/water.ts";

const settled = Effect.promise(() => new Promise((done) => setTimeout(done, 20)));

// Focus and what is said aloud need a real document, so these run on the browser's own host.
const shown = Effect.fn("shown")(function* (content: (h: Html.H<never>) => View.Child<never, any>) {
	const Page = Html.component({ message: Schema.Never, model: Schema.Null, name: "Page" }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => ToastProvider(h, { view: (toasts) => h.div(content(h) as never, toasts.viewport(h.div)) }),
	});
	const container = document.body.appendChild(document.createElement("div"));
	yield* Effect.addFinalizer(() => Effect.sync(() => container.remove()));
	yield* Layer.build(BrowserHost.mount(Page as never, {}, container) as Layer.Layer<never>);
	const find = (role: "button" | "radio" | "radiogroup" | "textbox", name: string) =>
		HtmlLocator.getByRole(container, role, { name }) as unknown as HTMLInputElement;
	const act = (run: () => void) => Effect.andThen(Effect.sync(run), settled);
	return {
		click: (role: "button" | "radio", name: string) => act(() => HtmlLocator.click(find(role, name))),
		described: () =>
			(document.activeElement?.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent),
		find,
		focus: () => document.activeElement?.getAttribute("name"),
		leave: (name: string) => act(() => find("textbox", name).dispatchEvent(new FocusEvent("blur"))),
		said: () => container.querySelector("[role=status]")?.textContent,
		type: (name: string, value: string) => act(() => HtmlLocator.type(find("textbox", name), value)),
	};
});

it.live("a refused save goes to the first field that is wrong, says why, and says it again", () =>
	Effect.scoped(
		Effect.gen(function* () {
			const Form = newExercise(saving(NewExercise, (input): Exercise => ({ ...input, version: 1 })).command);
			const { click, described, find, focus, leave, said, type } = yield* shown((h) => Form(h, {}));
			yield* type("Rest (seconds, optional)", "5");
			expect([said(), find("textbox", "Rest (seconds, optional)").getAttribute("aria-invalid")]).toEqual(["", "false"]);
			yield* leave("Rest (seconds, optional)");
			expect(said()).toBe("Rest: Enter 10 to 600 seconds");
			yield* click("button", "Save exercise");
			expect([focus(), described(), said()]).toEqual(["name", ["Required"], "Not saved. Name: Required. 1 more to fix."]);
			const spoken = document.querySelector("[role=status] p");
			yield* click("button", "Save exercise");
			expect(document.querySelector("[role=status] p")).not.toBe(spoken);
			yield* type("Name", "Row");
			yield* type("Rest (seconds, optional)", "60");
			yield* click("button", "Save exercise");
			expect(said()).toBe("Saved");
		}),
	),
);

it.live("a wrong row of a list says so on that row, and the list on every one", () =>
	Effect.scoped(
		Effect.gen(function* () {
			const Form = goalForm({ configure: saving(Settings, (input) => input).command } as never);
			const { click, described, focus, said, type } = yield* shown((h) =>
				Form(h, { props: { goalMaxMl: 3000, goalMl: 2000, quickAmountsMl: [250, 500] } }),
			);
			yield* type("Quick amounts 2", "9000");
			yield* click("button", "Save");
			expect([focus(), described(), said()]).toEqual([
				"quickAmountsMl.1",
				["Enter 1 to 5,000 mL"],
				"Not saved. Quick amounts 2: Enter 1 to 5,000 mL.",
			]);
			yield* type("Quick amounts 1", "");
			yield* type("Quick amounts 2", "");
			yield* click("button", "Save");
			expect([focus(), described()]).toEqual(["quickAmountsMl.0", ["Keep at least one amount"]]);
		}),
	),
);

it.live("an app's own stars are one named choice, with their error on them", () =>
	Effect.scoped(
		Effect.gen(function* () {
			const { command, saved } = saving(Rating, (input) => input);
			const Form = ratingForm(command);
			const { click, find, said } = yield* shown((h) => Form(h, { props: { itemId: "1" }, slots: { end: h.button.children("Not now") } }));
			yield* click("button", "Save rating");
			expect([
				find("radiogroup", "Your rating").getAttribute("aria-invalid"),
				find("radio", "1 star").getAttribute("aria-describedby"),
				said(),
			]).toEqual(["true", expect.stringMatching(/stars-error$/u), "Not saved. Your rating: Required."]);
			yield* click("radio", "3 stars");
			yield* click("button", "Not now");
			expect(saved).toEqual([]);
			yield* click("button", "Save rating");
			expect(saved).toEqual([{ itemId: "1", note: "", stars: 3 }]);
		}),
	),
);

class Taken extends Schema.TaggedError<Taken>()("Taken", { field: Schema.String, message: Schema.String }) {}

it.live("a refusal by the server takes the focus to its field, and a save in flight keeps it on the button", () =>
	Effect.scoped(
		Effect.gen(function* () {
			const Form = form(
				{
					name: "invite",
					payload: Schema.Struct({ email: Schema.NonEmptyString }),
					run: () => Effect.delay(Effect.fail(new Taken({ field: "email", message: "Already invited" })), "60 millis"),
				},
				(person, { save }) => [person.email("Email"), save("Invite")],
			);
			const { described, find, focus, said, type } = yield* shown((h) => Form(h, {}));
			yield* type("Email", "a@b.test");
			const button = find("button", "Invite");
			button.focus();
			HtmlLocator.click(button);
			yield* settled;
			expect([document.activeElement === button, button.disabled, button.getAttribute("aria-disabled"), said()]).toEqual([
				true,
				false,
				"true",
				"Saving…",
			]);
			yield* Effect.sleep("80 millis");
			expect([focus(), described(), said()]).toEqual(["email", ["Already invited"], "Not saved. Email: Already invited."]);
		}),
	),
);
