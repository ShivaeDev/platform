import { type Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import { lastSteps } from "@shivaedev/contract/lastSteps.ts";
import { phoneTheme } from "@shivaedev/test-story/client/phoneTheme.ts";
import { formAtWork } from "#test/notes/formAtWork.ts";
import { NOTICE } from "#test/notes/notice.ts";
import { pageLook } from "#test/notes/pageHead.ts";
import type { Person } from "#test/notes/people.ts";
import { saidIn } from "#test/notes/saidIn.ts";
import type { World } from "#test/notes/story.ts";

const NOTICE_PARTS = ["strong", "p:first-of-type", "button", "output, p + p"];

function titlesIn(results: readonly { readonly value: string }[]) {
	const titles = results.flatMap(({ value }) => [...value.matchAll(/"title":"(?<title>[^"]*)"/gu)].map(({ groups }) => groups?.title));
	return [...new Set(titles)];
}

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
	function moves(steps: number) {
		return Effect.flatMap(tab, ({ history }) => acts(() => Effect.sync(() => history.go(steps))));
	}
	return {
		address: () => Effect.map(tab, ({ history }) => history.location.pathname),
		addressInFull: () => Effect.map(tab, ({ history }) => history.location.href),
		announced: () => Effect.map(tab, ({ announced }) => announced()),
		changesThePassword: () =>
			Effect.flatMap(browser, (open) =>
				Effect.andThen(
					Effect.sync(() => world.host.people.endsSessions(person)),
					Effect.suspend(() => open.signIn(person)),
				),
			),
		closesTheTab: () => Effect.flatMap(browser, (open) => open.close),
		comesBack: () =>
			acts(() => Effect.forEach(["visibilitychange", "online"], (event) => Effect.sync(() => globalThis.dispatchEvent(new Event(event))))),
		dismisses: (message: string) =>
			Effect.flatMap(tab, ({ driver, noticesIn }) => {
				const cards = [...(noticesIn()?.querySelectorAll<HTMLElement>(NOTICE) ?? [])];
				const card = cards.find((notice) => notice.querySelector("p")?.textContent === message);
				return card === undefined
					? Effect.die(new Error(`No notice says "${message}"`))
					: Effect.andThen(driver.within(card).click({ name: "Dismiss", role: "button" }), Effect.suspend(driver.settle));
			}),
		draftsOnTheDevice: () => Effect.sync(() => Object.keys(globalThis.localStorage).filter((key) => key.startsWith("@shivaedev/form/"))),
		editor: () =>
			sees((driver, container) => ({
				status: (formAtWork(container) ?? container.querySelector("[aria-live=polite]"))?.textContent,
				text: driver.value({ label: "Text (optional)" }),
				title: driver.value({ label: "Title" }),
			})),
		error: (label: string) => sees((driver) => driver.fieldError({ label })),
		failureScreen: () =>
			sees((_, container) => {
				const alert = container.querySelector("[role=alert]");
				return { heading: container.querySelector("h1")?.textContent, says: alert === null ? undefined : saidIn(alert) };
			}),
		field: (label: string) => sees((driver) => driver.value({ label })),
		firstPaint: () => Effect.map(tab, ({ firstPaint }) => firstPaint),
		focus: () =>
			sees(() => {
				const { activeElement } = document;
				return activeElement instanceof HTMLInputElement ? activeElement.labels?.[0]?.textContent : activeElement?.textContent;
			}),
		follows: (name: string) => acts((driver) => driver.click({ name, role: "link" })),
		followsByKeyboard: (name: string) =>
			acts((driver) =>
				Effect.andThen(
					Effect.map(driver.find({ name, role: "link" }), (link) => link instanceof HTMLElement && link.focus()),
					driver.click({ name, role: "link" }),
				),
			),
		// The sync goes out after whatever the client cancelled for the pages it forgot, so the server has heard of that too.
		getsBackOnline: () => Effect.flatMap(browser, (open) => open.comesOnline),
		goesBack: () => moves(-1),
		goesForward: () => moves(1),
		isAskedToSignIn: () => Effect.flatMap(tab, ({ driver }) => Effect.asVoid(driver.find({ name: "Sign in", role: "button" }))),
		isShownHerTextFromBefore: () =>
			Effect.map(tab, ({ noticesIn, view }) =>
				[view.container, noticesIn()].some((place) => place?.textContent.includes("This is your text from before.")),
			),
		lastUsedAnOlderApp: () => Effect.flatMap(browser, (open) => open.olderSession),
		lingers: () => Effect.flatMap(tab, ({ driver, forgetsLeftPages }) => Effect.andThen(forgetsLeftPages, Effect.suspend(driver.sync))),
		links: () => sees((_, container) => [...container.querySelectorAll("nav a")].map((link) => link.textContent)),
		list: () => sees((_, container) => [...container.querySelectorAll("[aria-label=Notes] > li > span")].map((item) => item.textContent)),
		look: () => Effect.sync(pageLook),
		losesStoredData: () => Effect.flatMap(browser, (open) => open.losesStoredData),
		losesTheConnection: () => Effect.flatMap(browser, (open) => open.goesOffline),
		movesAwayFrom: (name: string) => acts((driver) => Effect.map(driver.find({ name, role: "button" }), (button) => button.blur())),
		movesTo: (name: string) => acts((driver) => Effect.map(driver.find({ name, role: "button" }), (button) => button.focus())),
		newNote: () =>
			sees((driver, container) => ({
				items: [...container.querySelectorAll<HTMLInputElement>("ol input")].map((item) => item.value),
				status: container.querySelector("[aria-label='New note'] [aria-live=polite]")?.textContent,
				title: driver.value({ label: "New note" }),
			})),
		notesOnTheDevice: () =>
			Effect.map(browser, ({ kept }) => Object.fromEntries([...kept].map(([user, results]) => [user, titlesIn([...results.values()])]))),
		noticeButtons: () =>
			Effect.map(tab, ({ noticesIn }) =>
				[...(noticesIn()?.querySelectorAll("button:not(:disabled, [aria-disabled=true])") ?? [])]
					.map(({ textContent }) => textContent)
					.filter((text) => text !== "Dismiss"),
			),
		notices: () =>
			Effect.map(tab, ({ noticesIn }) => [...(noticesIn()?.querySelectorAll(NOTICE) ?? [])].map((notice) => notice.querySelector("p")?.textContent)),
		noticesInFull: () =>
			Effect.map(tab, ({ noticesIn }) =>
				[...(noticesIn()?.querySelectorAll(NOTICE) ?? [])].map((card) =>
					NOTICE_PARTS.flatMap((part) => [...card.querySelectorAll(part)].map(({ textContent }) => textContent)).filter(
						(text) => text !== "Dismiss" && text !== "",
					),
				),
			),
		opensSignedInOn: Effect.fnUntraced(function* (owner: Person, path: string) {
			const shared = yield* world.browserOf(owner);
			world.browsers.set(person, shared);
			yield* shared.signIn(person);
			yield* shared.open(path);
		}),
		opensTab: (path: string) => Effect.flatMap(browser, (open) => open.open(path)),
		page: () => sees((_, container) => container.querySelector("h1")?.textContent ?? container.textContent),
		pageFails: (message: string) =>
			acts(() => Effect.sync(() => window.dispatchEvent(new ErrorEvent("error", { error: new Error(message), message })))),
		pageRejects: (message: string) =>
			acts(() => Effect.sync(() => window.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason: new Error(message) })))),
		phoneTurns: (theme: "dark" | "light") => phoneTheme(theme),
		pickedTheme: () => sees((_, container) => container.querySelector<HTMLInputElement | HTMLSelectElement>("select, [type=radio]:checked")?.value),
		picks: (words: string) => acts((driver) => driver.click({ label: words })),
		presses: (name: string) =>
			Effect.andThen(
				acts((driver) => driver.click({ name, role: "button" })),
				Effect.flatMap(browser, (open) => open.reloadsIfAsked),
			),
		readsHerName: () => sees((_, container) => container.querySelector("[aria-label='Signed in as']")?.textContent),
		reconnects: () => Effect.flatMap(tab, ({ reconnects }) => reconnects),
		region: (label: string) =>
			sees((_, container) => {
				const region = container.querySelector(`[aria-label="${label}"]`);
				const alert = region?.querySelector("[role=alert]");
				return alert ? saidIn(alert) : region?.textContent;
			}),
		reloads: () => Effect.flatMap(browser, (open) => open.reload),
		remembered: () => Effect.flatMap(browser, (open) => open.remembered),
		sentPage: () => Effect.map(tab, ({ sent }) => sent?.readout()),
		signsInOn: Effect.fnUntraced(function* (owner: Person) {
			world.browsers.set(person, yield* world.browserOf(owner));
			yield* acts((driver) => driver.enter({ label: "Name" }, person));
			yield* acts((driver) => driver.click({ name: "Sign in", role: "button" }));
		}),
		stepsBefore: () => Effect.sync(() => lastSteps().filter((step) => !step.startsWith("/"))),
		storageAnswers: () =>
			Effect.flatMap(browser, (open) =>
				Effect.andThen(
					open.storageAnswers,
					acts(() => Effect.void),
				),
			),
		storageStalls: () => Effect.flatMap(browser, (open) => open.storageStalls),
		switchesTab: () => Effect.flatMap(browser, (open) => open.showOtherTab),
		takesOverTheBrowserOf: Effect.fnUntraced(function* (owner: Person) {
			const shared = yield* world.browserOf(owner);
			yield* shared.signIn(person);
			world.browsers.delete(owner);
			world.browsers.set(person, shared);
		}),
		text: () => sees((_, container) => container.textContent),
		timesConnected: () => Effect.map(browser, (open) => open.timesConnected()),
		titleBar: () =>
			Effect.sync(() => ({ description: document.querySelector<HTMLMetaElement>("meta[name=description]")?.content, title: document.title })),
		touches: (name: string) =>
			acts((driver) => Effect.map(driver.find({ name, role: "link" }), (link) => link.dispatchEvent(new Event("touchstart", { bubbles: true })))),
		tries: Effect.fnUntraced(function* (name: string) {
			yield* acts((driver) => driver.enter({ label: "Name" }, name));
			yield* acts((driver) => driver.click({ name: "Sign in", role: "button" }));
		}),
		types: (label: string, value: string) => acts((driver) => driver.enter({ label }, value)),
		waits: (duration: Duration.Input) => acts(() => TestClock.adjust(duration)),
	};
}
