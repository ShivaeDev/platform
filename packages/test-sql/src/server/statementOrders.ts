export interface OrderStep {
	readonly call: number;
	readonly ready: readonly number[];
	readonly text: string;
}

interface Choice extends Pick<OrderStep, "call" | "ready"> {
	readonly before: number | undefined;
}

// A switch leaves a call that could have gone on. One found every race in an app that two found, with a fifth of the orders.
const SWITCHES = 1;

export function permutations<T>(items: readonly T[]): readonly (readonly T[])[] {
	return items.length < 2 ? [items] : items.flatMap((first) => permutations(items.filter((item) => item !== first)).map((rest) => [first, ...rest]));
}

function switchesIn(choices: readonly Choice[]) {
	return choices.filter(({ before, call, ready }) => before !== undefined && before !== call && ready.includes(before)).length;
}

// The orders that part from this one at a choice after those it was given.
export function neighbours(steps: readonly OrderStep[], given: number) {
	const choices: readonly Choice[] = steps
		.map(({ call, ready }, index) => ({ before: steps[index - 1]?.call, call, ready }))
		.filter(({ ready }) => ready.length > 1);
	return choices.flatMap((choice, index) =>
		index < given
			? []
			: choice.ready
					.filter((call) => call !== choice.call)
					.map((call) => [...choices.slice(0, index), { ...choice, call }])
					.filter((other) => switchesIn(other) <= SWITCHES)
					.map((other) => other.map(({ call }) => call)),
	);
}
