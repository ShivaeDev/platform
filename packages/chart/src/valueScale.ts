export interface ValueScale {
	readonly at: (value: number) => number;
	readonly ticks: readonly number[];
}

export interface ScaleOptions {
	readonly time?: boolean | undefined;
	readonly words?: ((value: number) => string) | undefined;
	readonly zero?: boolean | undefined;
}

const TICKS = 5;
const [SECOND, MINUTE, HOUR, DAY] = [1000, 60_000, 3_600_000, 86_400_000];
const CLOCK = [
	...[1, 2, 5, 10, 15, 30].map((each) => each * SECOND),
	...[1, 2, 5, 10, 15, 30].map((each) => each * MINUTE),
	...[1, 2, 3, 6, 12].map((each) => each * HOUR),
	...[1, 2, 7, 14, 28].map((each) => each * DAY),
];

function decimalStep(needed: number) {
	const size = 10 ** Math.floor(Math.log10(needed));
	return ([1, 2, 5].find((factor) => factor * size >= needed * (1 - 1e-9)) ?? 10) * size;
}

function roundStep(needed: number, time: boolean) {
	const clock = time && needed > SECOND / 2 ? CLOCK.find((step) => step >= needed * (1 - 1e-9)) : undefined;
	return clock ?? (time && needed > DAY ? decimalStep(needed / DAY) * DAY : decimalStep(needed));
}

function extent(values: readonly number[], zero: boolean) {
	let [low, high] = zero ? [0, 0] : [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
	for (const value of values) {
		low = Math.min(low, value);
		high = Math.max(high, value);
	}
	if (low > high || (low === 0 && high === 0)) {
		return [0, 1] as const;
	}
	const around = low === high ? Math.abs(low) / 100 : 0;
	return [low - around, high + around] as const;
}

function scaleOf(low: number, high: number, step: number): ValueScale {
	const first = Math.floor(low / step + 1e-9);
	const last = Math.max(first + 1, Math.ceil(high / step - 1e-9));
	return {
		at: (value) => (value / step - first) / (last - first),
		ticks: Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(15))),
	};
}

export function valueScale(values: readonly number[], { time = false, words = String, zero = true }: ScaleOptions = {}): ValueScale {
	const [low, high] = extent(values, zero);
	// Nobody trains half a time, so whole values get no tick between two of them.
	const whole = !time && values.some((value) => value !== 0) && values.every(Number.isInteger) ? 1 : 0;
	const finest = Math.max(roundStep((high - low) / (TICKS - 1), time), whole);
	// Words may round, and then the ticks lie further apart until no two of them read the same.
	let step = finest;
	for (let tries = 0; tries < 30; tries += 1) {
		const scale = scaleOf(low, high, step);
		if (new Set(scale.ticks.map(words)).size === scale.ticks.length) {
			return scale;
		}
		step = roundStep(step * 1.01, time);
	}
	return scaleOf(low, high, finest);
}
