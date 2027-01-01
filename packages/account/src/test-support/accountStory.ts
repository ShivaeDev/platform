import { Effect } from "effect";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { emailCode } from "@shivaedev/test-kits/email/code.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { appTestDatabase } from "@shivaedev/test-kits/host/appTestDatabase.ts";
import { type OpenedApp, openedApp } from "@shivaedev/test-kits/ui/openedApp.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { googleAccounts } from "#test/googleAccounts.ts";
import {
	hostApp,
	startClosedHost,
	startCodesHost,
	startHost,
	startRefusingHost,
	startSilentHost,
	startStrictHost,
	type startTallyHost,
} from "#test/hostApp.ts";
import { codesSite, site } from "#test/site.ts";

const PEOPLE = {
	alice: { password: "alice-has-a-long-password" },
	ben: { emailVerified: false, password: "ben-has-a-long-password" },
	erin: { timezone: "Pacific/Kiritimati" },
	grace: { providerAccounts: [{ accountId: "grace", providerId: "google" }] },
};
type Person = keyof typeof PEOPLE | "a visitor" | "another visitor";

export function passwordOf(person: "alice" | "ben") {
	return PEOPLE[person].password;
}

type Start = typeof startCodesHost | typeof startHost | typeof startTallyHost | typeof startSilentHost | typeof startStrictHost;

interface OpenedSite extends OpenedApp {
	readonly container: HTMLElement;
	readonly screen: ReturnType<OpenedApp["driver"]>;
}

const accountEngine = Effect.fnUntraced(function* (start: Start) {
	const google = yield* googleAccounts;
	const mail = yield* inbox();
	const host = yield* start({ env: google.env, replacements: mail.mailerLayer });
	const open: { site?: OpenedSite } = {};
	return { google, host, mail, open };
});
type Engine = Effect.Success<ReturnType<typeof accountEngine>>;

function siteOf({ open }: Engine) {
	if (open.site === undefined) {
		throw new Error("No page is open");
	}
	return open.site;
}

function textsIn({ container }: OpenedSite, selector: string) {
	return [...container.querySelectorAll(selector)].filter((shown) => shown.closest(".kit-hidden") === null).map(({ textContent }) => textContent);
}

type Site = Parameters<typeof openedApp>[0]["app"];

export function kitOf(start: Start, makesApp: () => Site = site) {
	return storyKit({
		...appTestDatabase(hostApp),
		create: () => accountEngine(start),
		inspect: ({ open: { site: shown } }) => ({ address: shown?.history.location.href, ...(shown === undefined ? {} : pageState(shown.container)) }),
		name: "account page",
		stages: [],
		verbs: (engine, story) => {
			const { google, host, mail, open } = engine;
			const visits = Effect.fnUntraced(function* (browser: Effect.Success<ReturnType<typeof host.visitor>>, path: string) {
				yield* open.site?.view.unmount ?? Effect.void;
				const visitor = { request: google.browses(browser), webSocketConstructor: browser.webSocketConstructor };
				const opened = yield* openedApp({ app: makesApp(), host, route: path, visitor });
				const screen = opened.driver(story.tell);
				open.site = { ...opened, container: opened.view.container, screen };
				yield* screen.settle();
			});
			const browsers = new Map<Person, Effect.Success<ReturnType<typeof host.visitor>>>();
			const browserOf = Effect.fnUntraced(function* (person: Person) {
				const isVisitor = person === "a visitor" || person === "another visitor";
				const browser = browsers.get(person) ?? (yield* isVisitor ? host.visitor() : host.signedIn(person, PEOPLE[person]));
				browsers.set(person, browser);
				return browser;
			});
			return {
				address: () => Effect.sync(() => siteOf(engine).history.location.href),
				buttons: () => Effect.sync(() => textsIn(siteOf(engine), "main button:not([aria-label])")),
				choosesAtGoogle: Effect.fnUntraced(function* (person: Person, googleAccount: string) {
					story.tell(`${person} chooses the Google account of ${googleAccount}`);
					const browser = yield* browserOf(person);
					const answer = yield* browser.request(yield* google.chooses(googleAccount));
					const { hash, pathname, search } = new URL(answer.headers.get("location") ?? "", host.origin);
					yield* visits(browser, `${pathname}${search}${hash}`);
				}),
				comesBack: Effect.fnUntraced(function* () {
					story.tell("the browser's back button brings the page as it was left");
					for (const visibilityState of ["hidden", "visible"]) {
						Object.defineProperty(document, "visibilityState", { configurable: true, value: visibilityState });
						document.dispatchEvent(new Event("visibilitychange"));
					}
					yield* siteOf(engine).screen.settle();
				}),
				dialog: () => Effect.sync(() => textsIn(siteOf(engine), ".kit-sheet :is(h1, p:not(.kit-error))")),
				everywhere: () => Effect.sync(() => textsIn(siteOf(engine), "nav a, nav button, main h1, main h2, main p, main button, main a, main label")),
				fills: (label: string, value: string) => siteOf(engine).screen.enter({ label }, value),
				focused: () =>
					Effect.sync(() => {
						const { activeElement: at } = document;
						return at instanceof HTMLInputElement ? at.labels?.[0]?.textContent : at?.getAttribute("aria-label");
					}),
				focusedHint: () =>
					Effect.sync(() => {
						const ids = document.activeElement?.getAttribute("aria-describedby")?.split(" ") ?? [];
						return ids.map((id) => document.querySelector(`#${CSS.escape(id)}`)?.textContent);
					}),
				follows: Effect.fnUntraced(function* (name: string) {
					yield* siteOf(engine).screen.click({ name, role: "link" });
					yield* siteOf(engine).screen.settle();
				}),
				heading: () => Effect.sync(() => textsIn(siteOf(engine), "h1")[0]),
				holds: (operation: string) => siteOf(engine).holds(operation),
				links: () => Effect.sync(() => textsIn(siteOf(engine), "main a")),
				mailedCode: Effect.fnUntraced(function* () {
					yield* host.jobs.runUntilIdle();
					return yield* emailCode(yield* mail.nextEmail);
				}),
				mailedLink: Effect.fnUntraced(function* () {
					yield* host.jobs.runUntilIdle();
					const { pathname, search } = new URL(yield* emailLink(yield* mail.nextEmail));
					return `${pathname}${search}`;
				}),
				mails: () =>
					Effect.andThen(
						host.jobs.runUntilIdle(),
						Effect.map(mail.emails(), ({ length }) => length),
					),
				mailTo: Effect.fnUntraced(function* () {
					yield* host.jobs.runUntilIdle();
					const { subject, to } = yield* mail.nextEmail;
					return `${subject} to ${to}`;
				}),
				notes: () => Effect.sync(() => textsIn(siteOf(engine), "main [role=group] > .kit-hint, main [role=status]")),
				notices: () => Effect.sync(() => textsIn(siteOf(engine), "[aria-label=Notices] p")),
				off: () => Effect.sync(() => textsIn(siteOf(engine), "main button:is(:disabled, [aria-disabled=true])")),
				opens: Effect.fnUntraced(function* (person: Person, path: string) {
					story.tell(`${person} opens ${path}`);
					yield* visits(yield* browserOf(person), path);
				}),
				presses: Effect.fnUntraced(function* (name: string) {
					yield* siteOf(engine).screen.click({ name, role: "button" });
					yield* siteOf(engine).screen.settle();
				}),
				reads: () => Effect.sync(() => textsIn(siteOf(engine), "main :is(h1, p)")),
				refusals: () => Effect.sync(() => textsIn(siteOf(engine), ".kit-error, [role=alert]")),
				rows: () => Effect.sync(() => textsIn(siteOf(engine), "section button[aria-label]")),
				spoken: () => Effect.sync(() => [...siteOf(engine).container.querySelectorAll(".kit-hidden[role=status]")].at(-1)?.textContent),
				timePasses: (time: "2 days" | "2 minutes" | "11 minutes") => host.timePasses(time),
				told: () => Effect.sync(() => [...textsIn(siteOf(engine), ".kit-error, [role=alert]"), ...textsIn(siteOf(engine), "[aria-label=Notices] p")]),
				untilUpToDate: () => siteOf(engine).screen.sync(),
				windowTitle: () => Effect.sync(() => document.title),
			};
		},
	});
}

export const account = kitOf(startHost);
export const withoutMail = kitOf(startSilentHost);
export const confirmedOnly = kitOf(startStrictHost);
export const withCodes = kitOf(startCodesHost, codesSite);
export const membersOnly = kitOf(startClosedHost, codesSite);
export const refusedByRule = kitOf(startRefusingHost, codesSite);
