// What a case can do to a page, in any browser. Safari is driven through WebDriver and the others through Playwright.
export interface Driver {
	readonly drag: (from: readonly [number, number], to: readonly [number, number]) => Promise<void>;
	readonly fill: (label: string, value: string) => Promise<void>;
	// What a screen reader is told of each part: its role and its name. Empty where a browser can't be asked.
	readonly heard: () => Promise<readonly string[]>;
	readonly key: (...keys: readonly Key[]) => Promise<void>;
	readonly note: (what: string, extra?: unknown) => Promise<void>;
	readonly open: (address: string) => Promise<void>;
	readonly phone: boolean;
	readonly press: (words: string, place?: number) => Promise<void>;
	readonly pressAt: (selector: string) => Promise<void>;
	readonly read: <A>(readout: () => A) => Promise<A>;
	readonly shot: (name: string) => Promise<void>;
}
export type Key = keyof typeof KEYS;
export const KEYS = {
	ArrowDown: "\uE015",
	ArrowLeft: "\uE012",
	ArrowRight: "\uE014",
	End: "\uE010",
	Enter: "\uE007",
	Escape: "\uE00C",
	Home: "\uE011",
	Tab: "\uE004",
};
