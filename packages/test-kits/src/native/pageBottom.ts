import { Effect } from "effect";

const HEIGHT = "height: calc(env(safe-area-inset-bottom))";

let browserObserver = globalThis.ResizeObserver;
let covered: (() => number) | undefined;
const observers = new Set<PageBottomObserver>();

export function liesDown(): boolean {
	return window.innerWidth > window.innerHeight;
}

export function iphoneBottom(lies = liesDown()): number {
	return lies ? 20 : 34;
}

export function iphoneBar(): number {
	return liesDown() ? 44 : 49;
}

// The test DOM has no layout, so an element has a height only when its style takes it from the phone, in a calc() because it drops a bare env().
// Every other element belongs to the observer that was there before.
class PageBottomObserver implements ResizeObserver {
	readonly #callback: ResizeObserverCallback;
	readonly #elements = new Map<Element, number | undefined>();
	readonly #others: ResizeObserver;
	constructor(callback: ResizeObserverCallback) {
		this.#callback = callback;
		this.#others = new browserObserver(callback);
		observers.add(this);
	}
	disconnect() {
		this.#others.disconnect();
		this.#elements.clear();
		observers.delete(this);
	}
	look() {
		const height = covered?.() ?? 0;
		const changed = [...this.#elements].filter(([, before]) => before !== height).map(([element]) => element);
		for (const element of changed) {
			this.#elements.set(element, height);
		}
		if (changed.length > 0) {
			const size = [{ blockSize: height, inlineSize: 0 }];
			this.#callback(
				changed.map((target) => ({
					borderBoxSize: size,
					contentBoxSize: size,
					contentRect: new DOMRect(0, 0, 0, height),
					devicePixelContentBoxSize: size,
					target,
				})),
				this,
			);
		}
	}
	observe(element: Element, options?: ResizeObserverOptions) {
		if (element.getAttribute("style")?.includes(HEIGHT) === true) {
			this.#elements.set(element, undefined);
			this.look();
		} else {
			this.#others.observe(element, options);
		}
	}
	unobserve(element: Element) {
		this.#elements.delete(element);
		this.#others.unobserve(element);
	}
}

export function pageBottomMoved(): void {
	for (const observer of observers) {
		observer.look();
	}
}

// The page's document takes its bottom from this phone for as long as the scope lasts.
export const phoneBottom = Effect.fnUntraced(function* (bottom: () => number) {
	yield* Effect.acquireRelease(
		Effect.sync(() => {
			const before = { browserObserver, covered };
			browserObserver = globalThis.ResizeObserver;
			covered = bottom;
			globalThis.ResizeObserver = PageBottomObserver;
			window.addEventListener("resize", pageBottomMoved);
			return before;
		}),
		(before) =>
			Effect.sync(() => {
				globalThis.ResizeObserver = browserObserver;
				({ browserObserver, covered } = before);
				window.removeEventListener("resize", pageBottomMoved);
			}),
	);
});
