const CLICKS = 4;
const WITHIN_MILLIS = 3000;

export interface Press {
	readonly at: number;
	readonly target: unknown;
}

// The presses that still count once this one has come: those of the same thing, shortly before.
export function pressesWith(earlier: readonly Press[], press: Press): readonly Press[] {
	return [...earlier.filter(({ at, target }) => target === press.target && press.at - at <= WITHIN_MILLIS), press];
}

export function isFrustrated(presses: readonly Press[]): boolean {
	return presses.length >= CLICKS;
}
