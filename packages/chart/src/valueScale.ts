export interface ValueScale {
	readonly at: (value: number) => number;
	readonly ticks: readonly number[];
}

export interface ScaleOptions {
	// Bars and areas start at zero, because their size is what a person reads.
	readonly fit?: boolean | undefined;
	readonly steps?: readonly number[] | undefined;
}

const TICKS = 5;

function roundStep(span: number, steps: readonly number[] | undefined) {
	const needed = span / (TICKS - 1);
	const given = steps?.find((step) => step >= needed);
	if (given !== undefined) {
		return given;
	}
	const size = 10 ** Math.floor(Math.log10(needed));
	return ([1, 2, 5].find((factor) => factor * size >= needed * (1 - 1e-9)) ?? 10) * size;
}

function extent(values: readonly number[], fit: boolean) {
	let [low, high] = fit ? [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY] : [0, 0];
	for (const value of values) {
		low = Math.min(low, value);
		high = Math.max(high, value);
	}
	if (low > high) {
		return [0, 1] as const;
	}
	return low === high ? ([low, low + (Math.abs(low) || 1)] as const) : ([low, high] as const);
}

// Runs from one round number to another. `at` says how far up a value stands, from 0 to 1.
export function valueScale(values: readonly number[], { fit = false, steps }: ScaleOptions = {}): ValueScale {
	const [low, high] = extent(values, fit);
	const step = roundStep(high - low, steps);
	const first = Math.floor(low / step + 1e-9);
	const last = Math.max(first + 1, Math.ceil(high / step - 1e-9));
	return {
		at: (value) => (value / step - first) / (last - first),
		ticks: Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(12))),
	};
}
