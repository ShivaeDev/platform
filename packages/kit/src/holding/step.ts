import { Effect, Equal, Match } from "effect";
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

// The new value usually comes right after the answer, and with a bad connection minutes later. Where the page was read and does not have it,
// the switch says again what the page says.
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

function waits({ me }: Held): Step["runs"] {
	return Command.map(WaitBeforeGoingBack.make({}), () => teller(me)({ _tag: "Waited" }));
}

function answered(held: Held, { sends, shown }: Extract<What, { _tag: "Answered" }>, is: unknown): Step {
	const { me, next, press, wants } = held;
	if (next !== undefined && !Equal.equals(next.does.wants, press?.does.wants)) {
		return acts(held, next);
	}
	const isBehind = wants !== undefined && !Equal.equals(wants, is);
	const reads = shown === undefined ? waits(held) : Command.map(shown, () => teller(me)({ _tag: "Shown" }));
	return {
		keeps: { asking: false, next: undefined, running: false, wants: isBehind ? wants : undefined },
		runs: isBehind ? reads : undefined,
		sends,
	};
}

function redrawn({ failed: words, press, running, wants }: Held, is: unknown): Step {
	const isDone = words !== undefined && Equal.equals(press?.does.wants, is);
	return running || !(isDone || Equal.equals(wants, is)) ? {} : { keeps: { wants: undefined, ...(isDone && { failed: undefined }) } };
}

// What somebody chose last is sent also when the choice before it failed, or Try again would bring that one back.
function failed(held: Held, { elsewhere, read, words }: Extract<What, { _tag: "Failed" }>): Step {
	const { asking, me, next, press } = held;
	if (next !== undefined && !Equal.equals(next.does.wants, press?.does.wants)) {
		return acts(held, next);
	}
	return {
		keeps: { failed: elsewhere && !asking ? undefined : words, next: undefined, running: false, wants: undefined },
		runs: read && Command.map(read, () => teller(me)({ _tag: "Read" })),
	};
}

export function step(held: Held, what: What, drawing: Drawing): Step {
	const { is } = drawing.drawn;
	const { asking, open, press, running, wants } = held;
	return Match.valueTags(what, {
		Answered: (answer) => answered(held, answer, is),
		Confirmed: () => (running || !asking || press === undefined ? {} : acts(held, press)),
		Failed: (failure) => failed(held, failure),
		Opened: ({ item, sends }) => ({ keeps: { item, left: undefined, open: true }, sends }),
		Pressed: (happened) => pressed(held, happened.press),
		QuestionSettled: () => (asking || running ? {} : { keeps: { press: undefined } }),
		Read: () => ({}),
		Redrawn: () => redrawn(held, is),
		Refused: () => (running ? {} : { keeps: { asking: false, failed: undefined } }),
		Settled: () => ({ keeps: { left: undefined } }),
		Shown: () => (running || wants === undefined ? {} : { runs: waits(held) }),
		Shut: ({ sends }) => ({ keeps: open ? { left: drawing, open: false } : {}, sends }),
		Waited: () => (running ? {} : { keeps: { wants: undefined } }),
	});
}
