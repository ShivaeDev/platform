// Marginalia, a running workout: `logTyped` in src/modules/workouts/client/session/useLogger.ts. One press logs every set that was typed, each with
// its own command. A set that could not be saved keeps what was typed and is not logged twice on the next press.
import { Effect, identity } from "effect";
import * as Result from "effect/Result";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { api } from "#test/uses/api/api.ts";

type Typed = Readonly<Record<string, string>>;
const SETS = ["1", "2", "3"];

const logTyped = Effect.fnUntraced(function* (typed: Typed) {
	const sets = Object.entries(typed).map(([id, reps]) => ({ id, reps: Number(reps) }));
	const results = yield* Effect.forEach(sets, (set) => Effect.result(api.workouts.logSet.run(set)));
	const saved = new Set(sets.filter((_, index) => results.at(index)?.pipe(Result.isSuccess)).map(({ id }) => id));
	return { missed: sets.length - saved.size, saved };
});

export const WorkoutPage = page("/workout", {
	state: { typed: identity<Typed>({}) },
	title: "Workout",
	view: (h, { set, title, typed }) =>
		h.main(
			h.h1(title),
			SETS.map((id) =>
				Input(h, `Reps of set ${id}`)
					.key(id)
					.value(typed[id] ?? "")
					.on("input", ({ value }) => set({ typed: (before) => ({ ...before, [id]: value }) })),
			),
			Button(h, "Log all", {
				disabled: Object.keys(typed).length === 0,
				onDone: ({ saved }) => set({ typed: (before) => Object.fromEntries(Object.entries(before).filter(([id]) => !saved.has(id))) }),
				runs: send(logTyped, typed, { says: ({ missed }) => (missed > 0 ? `${missed} could not be saved. They are still here.` : undefined) }),
			}),
		),
	who: "signedIn",
});
