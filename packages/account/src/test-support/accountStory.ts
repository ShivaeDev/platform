import { Effect } from "effect";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { appTestDatabase } from "@shivaedev/test-kits/host/appTestDatabase.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { googleAccounts } from "#test/googleAccounts.ts";
import { hostApp, startHost } from "#test/hostApp.ts";
import { type OpenedSite, openedSite } from "#test/openedSite.ts";

const PEOPLE = {
	alice: { password: "alice-has-a-long-password" },
	ben: { emailVerified: false, password: "ben-has-a-long-password" },
	grace: { providerAccounts: [{ accountId: "grace", providerId: "google" }] },
};
type Person = keyof typeof PEOPLE | "a visitor" | "another visitor";

export function passwordOf(person: "alice" | "ben") {
	return PEOPLE[person].password;
}

const accountEngine = Effect.gen(function* () {
	const google = yield* googleAccounts;
	const mail = yield* inbox();
	const host = yield* startHost({ env: google.env, replacements: mail.mailerLayer });
	const open: { site?: OpenedSite } = {};
	return { google, host, mail, open };
});
type Engine = Effect.Success<typeof accountEngine>;

function siteOf({ open: { site } }: Engine) {
	if (site === undefined) {
		throw new Error("No page is open");
	}
	return site;
}

function textsIn({ container }: OpenedSite, selector: string) {
	return [...container.querySelectorAll(selector)].filter((shown) => shown.closest(".kit-hidden") === null).map(({ textContent }) => textContent);
}

export const account = storyKit({
	...appTestDatabase(hostApp),
	create: () => accountEngine,
	inspect: ({ open: { site } }) => ({ address: site?.history.location.href, ...(site === undefined ? {} : pageState(site.container)) }),
	name: "account page",
	stages: [],
	verbs: (engine, story) => {
		const { google, host, mail, open } = engine;
		const visits = Effect.fnUntraced(function* (browser: Effect.Success<ReturnType<typeof host.visitor>>, path: string) {
			yield* open.site?.unmount ?? Effect.void;
			open.site = yield* openedSite(
				host.origin,
				{ request: google.browses(browser), tell: story.tell, webSocketConstructor: browser.webSocketConstructor },
				path,
			);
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
			buttons: () => Effect.sync(() => textsIn(siteOf(engine), "main button")),
			choosesAtGoogle: Effect.fnUntraced(function* (person: Person, googleAccount: string) {
				story.tell(`${person} chooses the Google account of ${googleAccount}`);
				const browser = yield* browserOf(person);
				const answer = yield* browser.request(yield* google.chooses(googleAccount));
				const { hash, pathname, search } = new URL(answer.headers.get("location") ?? "", host.origin);
				yield* visits(browser, `${pathname}${search}${hash}`);
			}),
			dialog: () => Effect.sync(() => textsIn(siteOf(engine), ".kit-dialog :is(h2, p:not(.kit-error))")),
			fills: (label: string, value: string) => siteOf(engine).driver.enter({ label }, value),
			heading: () => Effect.sync(() => textsIn(siteOf(engine), "h1")[0]),
			mailedLink: Effect.fnUntraced(function* () {
				yield* host.jobs.runUntilIdle();
				const { pathname, search } = new URL(yield* emailLink(yield* mail.nextEmail));
				return `${pathname}${search}`;
			}),
			mailTo: Effect.fnUntraced(function* () {
				yield* host.jobs.runUntilIdle();
				const { subject, to } = yield* mail.nextEmail;
				return `${subject} to ${to}`;
			}),
			notes: () => Effect.sync(() => textsIn(siteOf(engine), "main [role=status]")),
			notices: () => Effect.sync(() => textsIn(siteOf(engine), "[aria-label=Notifications] p")),
			opens: Effect.fnUntraced(function* (person: Person, path: string) {
				story.tell(`${person} opens ${path}`);
				yield* visits(yield* browserOf(person), path);
			}),
			presses: Effect.fnUntraced(function* (name: string) {
				yield* siteOf(engine).driver.click({ name, role: "button" });
				yield* siteOf(engine).driver.settle();
			}),
			refusals: () => Effect.sync(() => textsIn(siteOf(engine), ".kit-error, [role=alert]")),
			rows: () => Effect.sync(() => textsIn(siteOf(engine), "section button[aria-label]")),
			timePasses: (time: "2 days") => host.timePasses(time),
			untilUpToDate: () => siteOf(engine).driver.sync(),
		};
	},
});
