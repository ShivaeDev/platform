import { Effect, Match } from "effect";
import { Command } from "effect/ui";
import type { Drawing } from "#holding/Drawing.ts";
import type { Held } from "#holding/Held.ts";
import type { Press } from "#holding/Press.ts";
import { teller, type What } from "#holding/teller.ts";

interface Step {
	readonly keeps?: Partial<Held>;
	readonly runs?: Command.Command<unknown, unknown> | undefined;
	readonly sends?: unknown;
}

// The new value usually comes right after the answer. Where it never does, the switch says again what the page says.
export const WaitBeforeGoingBack = Command.make("kit/WaitBeforeGoingBack", { args: {} }, () => Effect.sleep("3 seconds"));

function acts({ asking }: Held, press: Press): Step {
	const { runs, sends, wants } = press.does;
	const running = runs !== undefined;
	return { keeps: { asking: running && asking, failed: undefined, next: undefined, press, running, wants }, runs, sends };
}

function pressed(held: Held, press: Press): Step {
	const { asks, wants } = press.does;
	if (held.running) {
		return held.asking || wants === undefined ? {} : { keeps: { next: press, wants } };
	}
	return asks ? { keeps: { asking: true, failed: undefined, press } } : acts(held, press);
}

function answered(held: Held, sends: unknown, is: unknown): Step {
	const { me, next, press, wants } = held;
	if (next !== undefined && next.does.wants !== press?.does.wants) {
		return acts(held, next);
	}
	const waits = wants !== undefined && wants !== is;
	return {
		keeps: { asking: false, next: undefined, running: false, wants: waits ? wants : undefined },
		runs: waits ? Command.map(WaitBeforeGoingBack.make({}), () => teller(me)({ _tag: "Waited" })) : undefined,
		sends,
	};
}

// What becomes of a control when something happens to it. A second yes, or one after the no, reaches a question that is on its way out.
export function step(held: Held, what: What, drawing: Drawing): Step {
	const { is } = drawing.drawn;
	const { asking, open, press, running, wants } = held;
	return Match.valueTags(what, {
		Answered: ({ sends }) => answered(held, sends, is),
		Confirmed: () => (running || !asking || press === undefined ? {} : acts(held, press)),
		Failed: ({ words }) => ({ keeps: { failed: words, next: undefined, running: false, wants: undefined } }),
		Opened: ({ item, sends }) => ({ keeps: { item, left: undefined, open: true }, sends }),
		Pressed: (happened) => pressed(held, happened.press),
		QuestionSettled: () => (asking || running ? {} : { keeps: { press: undefined } }),
		Redrawn: () => (!running && wants === is ? { keeps: { wants: undefined } } : {}),
		Refused: () => (running ? {} : { keeps: { asking: false, failed: undefined } }),
		Settled: () => ({ keeps: { left: undefined } }),
		Shut: ({ sends }) => ({ keeps: open ? { left: drawing, open: false } : {}, sends }),
		Waited: () => (running ? {} : { keeps: { wants: undefined } }),
	});
}
