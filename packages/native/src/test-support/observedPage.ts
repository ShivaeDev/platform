import { Effect, Exit, Scope } from "effect";
import { fakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notes } from "#test/notes.ts";

// The browser's observer, which tells of every element it was given when the story says so.
const browser = Effect.acquireRelease(
	Effect.sync(() => {
		const before = globalThis.ResizeObserver;
		const observers = new Set<BrowserObserver>();
		class BrowserObserver implements ResizeObserver {
			readonly elements = new Set<Element>();
			readonly tell: () => void;
			constructor(callback: ResizeObserverCallback) {
				this.tell = () => {
					if (this.elements.size > 0) {
						callback([], this);
					}
				};
				observers.add(this);
			}
			disconnect() {
				this.elements.clear();
			}
			observe(element: Element) {
				this.elements.add(element);
			}
			unobserve(element: Element) {
				this.elements.delete(element);
			}
		}
		globalThis.ResizeObserver = BrowserObserver;
		return { BrowserObserver, before, observers };
	}),
	({ before }) =>
		Effect.sync(() => {
			globalThis.ResizeObserver = before;
		}),
);

export const observedPage = storyKit({
	*create() {
		const { BrowserObserver, observers } = yield* browser;
		const heard: string[] = [];
		return { BrowserObserver, heard, observers, phone: yield* Scope.make() };
	},
	name: "page that observes its own elements",
	stages: ["phone"],
	verbs: (engine, story) => {
		const box = document.createElement("div");
		const observer = new ResizeObserver(() => {
			engine.heard.push("the box");
		});
		return {
			boxGrows: () =>
				Effect.sync(() => {
					story.tell("a box of the page grows");
					for (const { tell } of engine.observers) {
						tell();
					}
				}),
			heard: () => Effect.sync(() => [...engine.heard]),
			observer: () => Effect.sync(() => (globalThis.ResizeObserver === engine.BrowserObserver ? "the browser's" : "the phone's")),
			observesBox: () =>
				Effect.sync(() => {
					story.tell("the page observes a box of its own");
					observer.observe(box);
				}),
			phoneEnds: () => {
				story.tell("the story of the phone ends");
				return Scope.close(engine.phone, Exit.void);
			},
			stopsObserving: () =>
				Effect.sync(() => {
					story.tell("the page stops to observe its box");
					observer.disconnect();
				}),
		};
	},
});

export function shownOn(system: PhoneSystem) {
	return observedPage.trait("phone", `${system} shows the page`, function* (engine) {
		yield* Effect.addFinalizer(() => Scope.close(engine.phone, Exit.void));
		yield* fakePhone({ app: notes.app, host: notes.app.origin, system }).pipe(Scope.provide(engine.phone));
	});
}
