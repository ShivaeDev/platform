// Meander's CMS, a simulation: cms/src/client/sim/useRunForm.ts with useRunProgress.ts. It says how far it is while it runs, and Stop ends it. An
// upload with progress would be the same: work that tells more than its answer.
import { Effect, identity } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { UiAtom } from "effect/ui";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Meter } from "@shivaedev/kit/Meter.ts";
import { SimulationFailed } from "#test/uses/host/refusals.ts";

const LIVES = 4;
export const engine = { breaksAt: -1 };

const progress = Atom.make({ done: 0, stops: false });
const Progress = UiAtom.share(progress, { name: "SimulationProgress" });

const simulate = Effect.fnUntraced(function* () {
	const registry = yield* AtomRegistry.AtomRegistry;
	registry.set(progress, { done: 0, stops: false });
	for (let life = 0; life < LIVES && !registry.get(progress).stops; life += 1) {
		if (life === engine.breaksAt) {
			return yield* Effect.fail(new SimulationFailed({ message: `Life ${life} never ends.` }));
		}
		yield* Effect.delay(
			Effect.sync(() => registry.update(progress, (now) => ({ ...now, done: life + 1 }))),
			"1 second",
		);
	}
	return registry.get(progress).done;
});

export const SimulationPage = page("/simulation", {
	queries: () => ({ progress }),
	state: { lives: identity<number | null>(null) },
	title: "Simulation",
	view: (h, { lives, progress: { done }, sending, set, title }) =>
		h.main(
			h.h1(title),
			sending(simulate)
				? [
						Meter(h, "Lives", { max: LIVES, says: `${done} of ${LIVES}`, value: done }),
						Button(h, "Stop", { runs: Progress.set({ done, stops: true }) }),
					]
				: Button(h, "Run", {
						onDone: (value) => set({ lives: value }),
						runs: send(simulate, {}),
					}),
			lives !== null && !sending(simulate) && h.p(`${lives} lives simulated.`),
		),
	who: "signedIn",
});
