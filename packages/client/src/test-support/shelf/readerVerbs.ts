import { Effect } from "effect";
import { lastSteps } from "@shivaedev/contract/lastSteps.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { sessionHome } from "#sessionHome.ts";
import type { OpenShelf } from "#test/shelf/open.ts";
import { type Person, sessionOf } from "#test/shelf/people.ts";
import { pageDrafts } from "#ui/PersonDrafts.ts";

function typeInto(box: Element, letter: string) {
	if (box instanceof HTMLInputElement) {
		box.value += letter;
		box.dispatchEvent(new Event("input", { bubbles: true }));
	}
}

export function readerVerbs({ page, pending, signedIn, work }: OpenShelf, tell: (line: string) => void) {
	function root() {
		if (page.container === undefined) {
			throw new Error("Nobody has the app open");
		}
		return page.container;
	}
	const driver = screenDriver({ act: work.act, pending, root, tell });
	function acts(does: () => void) {
		return Effect.andThen(
			Effect.promise(() => work.act(async () => does())),
			Effect.suspend(() => driver.settle()),
		);
	}
	function moves(steps: number) {
		const moved = Effect.callback<void>((resume) => {
			globalThis.addEventListener("popstate", () => resume(Effect.void), { once: true });
			page.go?.(steps);
		});
		return Effect.andThen(
			moved,
			Effect.suspend(() => driver.settle()),
		);
	}
	return {
		address: () => Effect.sync(() => page.href?.()),
		askedForGuests: () => Effect.sync(() => [...signedIn.guestsAskedFor]),
		becomes: (person: Person | null, { keepsLoans = false } = {}) => {
			tell(`${person ?? "nobody"} is signed in${keepsLoans ? " and keeps the loans" : ""} when she comes back to the app`);
			signedIn.as = person && sessionOf(person, keepsLoans);
			return acts(() => globalThis.dispatchEvent(new Event("visibilitychange")));
		},
		follows: (name: string) =>
			Effect.andThen(
				driver.click({ name, role: "link" }),
				Effect.suspend(() => driver.settle()),
			),
		goesBack: () => moves(-1),
		goesForward: () => moves(1),
		hearsThroughout: () => {
			const said: string[] = [];
			const listening = new MutationObserver((changes) => {
				const regions = new Set(changes.map(({ target }) => (target instanceof Element ? target : target.parentElement)?.closest("[aria-live]")));
				said.push(...[...regions].flatMap((region) => region?.textContent || []));
			});
			listening.observe(document.body, { characterData: true, childList: true, subtree: true });
			return () => {
				listening.disconnect();
				return said;
			};
		},
		isAt: () => Effect.sync(() => ({ address: page.href?.(), heading: root().querySelector("h1")?.textContent, window: document.title })),
		keepsDraft: () => {
			tell("the device keeps a draft of Ada's");
			return Effect.acquireRelease(
				Effect.sync(() => localStorage.setItem("@shivaedev/form/draft/Ada/memo", "{}")),
				() => Effect.sync(() => localStorage.clear()),
			);
		},
		// A link outside of the app's own pages, such as one in a mail that the browser opens here.
		landsOn: (address: string) => {
			tell(`she lands on ${address}`);
			return acts(() => {
				globalThis.history.pushState(null, "", address);
				globalThis.dispatchEvent(new PopStateEvent("popstate"));
			});
		},
		leavesBehind: () =>
			Effect.suspend(() => {
				const home = page.registry?.get(sessionHome) ?? page.registry;
				const left = Effect.sync(() => [...lastSteps(), ...Object.keys(localStorage).filter((key) => key.includes("/draft/"))]);
				return home === undefined ? left : home.get(pageDrafts).queue.withPermit(left);
			}),
		marked: () => Effect.sync(() => [...root().querySelectorAll("a[aria-current=page]")].map((link) => link.textContent)),
		menu: () => Effect.sync(() => [...root().querySelectorAll("nav[aria-label=Main] a")].map((link) => link.textContent)),
		presses: (name: string) =>
			Effect.andThen(
				driver.click({ name, role: "button" }),
				Effect.suspend(() => driver.settle()),
			),
		sees: () => Effect.sync(() => driver.text()),
		// Keeps what stood on the screen after each change of it, until it is asked.
		seesThroughout: () => {
			const screens = new Set<string>();
			const watching = new MutationObserver(() => screens.add(driver.text()));
			watching.observe(root(), { characterData: true, childList: true, subtree: true });
			return () => {
				watching.disconnect();
				return [...screens];
			};
		},
		settles: () => Effect.suspend(() => driver.settle()),
		turnsOutToBe: (person: Person) => {
			tell(`the server answers that ${person} is signed in`);
			signedIn.as = sessionOf(person, false);
			signedIn.isSilent = false;
			return acts(() => signedIn.answers?.());
		},
		types: (label: string, words: string) =>
			Effect.andThen(
				driver.enter({ label }, words),
				Effect.suspend(() => driver.settle()),
			),
		typesOn: (label: string, words: string) => {
			tell(`she types ${JSON.stringify(words)} into ${label}, letter by letter`);
			return Effect.forEach(words, (letter) => Effect.flatMap(driver.find({ label }), (box) => acts(() => typeInto(box, letter))), { discard: true });
		},
		written: (label: string) => Effect.sync(() => driver.value({ label })),
	};
}
