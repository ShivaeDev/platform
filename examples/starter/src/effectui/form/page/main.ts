import { Effect, Layer, Schema } from "effect";
import type { View } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import type { NotesClient } from "#effectui/client.ts";
import { bookSession, servePlate } from "#effectui/form/apps/marginalia.ts";
import { Booking, ServePlate } from "#effectui/form/apps/schemas.ts";
import { type Exercise, NewExercise, newExercise } from "#effectui/form/exercises.ts";
import { noteCreate } from "#effectui/form/NoteCreate.ts";
import { Rating, ratingForm } from "#effectui/form/rating.ts";
import { goalForm, Settings, type Water } from "#effectui/form/water.ts";
import { NoteFields } from "#modules/notes/model.ts";
import "#client/main.css";

const root = document.querySelector("#root") as HTMLElement;
const which = window.location.hash.slice(1);
const saved: unknown[] = [];
Object.assign(window, { saved });
const slow = <P extends Schema.Top, A>(payload: P, answer: (input: P["Type"]) => A) => ({
	name: which,
	payload,
	run: (input: P["Type"]) => Effect.sync(() => (saved.push(input), answer(input))).pipe(Effect.delay(300)),
});
const same = <T>(input: T) => input;
const Note = noteCreate({ create: slow(NoteFields, (input) => ({ id: 1, version: 1, ...input })) } as unknown as NotesClient);
const Exercises = newExercise(slow(NewExercise, (input): Exercise => ({ ...input, version: 1 })));
const Goal = goalForm({ configure: slow(Settings, same) } as unknown as Water);
const Serve = servePlate(slow(ServePlate, same));
const Book = bookSession(slow(Booking, same));
const Rate = ratingForm(slow(Rating, same));
const PAGES: Readonly<Record<string, readonly [title: string, draw: (h: Html.H<never>) => View.Child<never, any>]>> = {
	book: [
		"Book a session",
		(h) =>
			Book(h, {
				props: {
					clients: Array.from({ length: 9 }, (_, at) => [`c${at}`, `Client ${at}`] as const),
					known: { place: "Gym" },
					minutes: 60,
					zone: "Europe/Berlin",
				},
			}),
	],
	exercise: ["New exercise", (h) => Exercises(h, {})],
	goal: ["Water goal", (h) => Goal(h, { props: { goalMaxMl: 3000, goalMl: 2000, quickAmountsMl: [250, 500, 750] } })],
	note: ["Notes", (h) => Note(h, {})],
	rate: ["Rate it", (h) => Rate(h, { props: { itemId: "1" } })],
	serve: [
		"Eat from pot",
		(h) =>
			Serve(h, {
				props: {
					eaterId: null,
					left: { calories: 1000, grams: 500, name: "Chili" },
					loggedAt: new Date(),
					people: [["ada", "Ada"]],
					potId: "7b0f4f0e-7a55-4a3e-9a58-0f1c8f1f3c11",
				},
			}),
	],
};
const [title, draw] = PAGES[which] ?? ["", () => null];
const Page = Html.component({ message: Schema.Never, model: Schema.Null, name: "Page" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) =>
		ToastProvider(h, {
			view: (toasts) =>
				h.main
					.class("mx-auto max-w-xl space-y-4 p-4")
					.children(h.h1.class("text-lg font-semibold").children(title), draw(h), toasts.viewport(h.div)) as never,
		}),
});
Effect.runFork(Layer.launch(BrowserHost.mount(Page as never, {} as never, root) as Layer.Layer<never>));
