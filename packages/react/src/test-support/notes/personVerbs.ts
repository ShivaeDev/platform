import { Effect } from "effect";
import type { Person } from "#test/notes/people.ts";
import type { World } from "#test/notes/story.ts";

export function personVerbs(world: World, person: Person) {
	const browser = Effect.suspend(() => {
		const open = world.browsers.get(person);
		return open === undefined ? Effect.die(new Error(`${person} has no page open`)) : Effect.succeed(open);
	});
	const tab = Effect.map(browser, (open) => open.tab());
	function acts(does: (driver: ReturnType<Effect.Success<typeof browser>["tab"]>["driver"]) => Effect.Effect<unknown>) {
		return Effect.flatMap(tab, ({ driver }) => Effect.andThen(does(driver), Effect.suspend(driver.settle)));
	}
	function sees<A>(read: (driver: Effect.Success<typeof tab>["driver"], container: HTMLElement) => A) {
		return Effect.map(tab, ({ driver, view }) => read(driver, view.container));
	}
	return {
		address: () => Effect.map(tab, ({ history }) => history.location.pathname),
		closesTheTab: () => Effect.flatMap(browser, (open) => open.close),
		editor: () =>
			sees((driver, container) => ({
				status: container.querySelector("[aria-live=polite]")?.textContent,
				text: driver.value({ label: "Text" }),
				title: driver.value({ label: "Title" }),
			})),
		error: (label: string) => sees((driver) => driver.fieldError({ label })),
		field: (label: string) => sees((driver) => driver.value({ label })),
		follows: (name: string) => acts((driver) => driver.click({ name, role: "link" })),
		// The sync goes out after whatever the client cancelled for the pages it forgot, so the server has heard of that too.
		lingers: () => Effect.flatMap(tab, ({ driver, forgetsLeftPages }) => Effect.andThen(forgetsLeftPages, Effect.suspend(driver.sync))),
		list: () => sees((_, container) => [...container.querySelectorAll("[aria-label=Notes] > li")].map((item) => item.textContent)),
		newNote: () =>
			sees((driver, container) => ({
				items: [...container.querySelectorAll<HTMLInputElement>("ol input")].map((item) => item.value),
				status: container.querySelector("[aria-label='New note'] > [aria-live=polite]")?.textContent,
				title: driver.value({ label: "New note" }),
			})),
		notices: () => sees((_, container) => [...container.querySelectorAll("[data-notice] > p")].map((notice) => notice.textContent)),
		opensTab: (path: string) => Effect.flatMap(browser, (open) => open.open(path)),
		picks: (label: string, value: string) => acts((driver) => driver.select({ label }, value)),
		presses: (name: string) => acts((driver) => driver.click({ name, role: "button" })),
		reloads: () => Effect.flatMap(browser, (open) => open.reload),
		signsInOn: Effect.fnUntraced(function* (owner: Person) {
			world.browsers.set(person, yield* world.browserOf(owner));
			yield* acts((driver) => driver.enter({ label: "Name" }, person));
			yield* acts((driver) => driver.click({ name: "Sign in", role: "button" }));
		}),
		storageAnswers: () =>
			Effect.flatMap(browser, ({ storage }) =>
				Effect.andThen(
					storage.open,
					acts(() => Effect.void),
				),
			),
		storageStalls: () => Effect.flatMap(browser, ({ storage }) => storage.close),
		storedInTheBrowser: () => Effect.sync(() => Object.keys(globalThis.localStorage)),
		switchesTab: () => Effect.flatMap(browser, (open) => open.showOtherTab),
		types: (label: string, value: string) => acts((driver) => driver.enter({ label }, value)),
	};
}
