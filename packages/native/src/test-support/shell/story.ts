import { DateTime, type Duration, Effect, Fiber, Layer } from "effect";
import { TestClock } from "effect/testing";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { namedHost } from "@shivaedev/contract/namedHost.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { pushTables } from "@shivaedev/push/server/pushTables.ts";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { withLive } from "@shivaedev/test/withLive.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { type FakePushOptions, fakePush } from "@shivaedev/test-kits/native/adapters/fakePush.ts";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { phoneSteps } from "@shivaedev/test-kits/native/phoneSteps.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { phoneTheme } from "@shivaedev/test-story/client/phoneTheme.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { NativeFailed } from "#client/NativeFailed.ts";
import { loadDevelopmentPage } from "#test/loadDevelopmentPage.ts";
import { hostOf, olderWebView, type Shell, silenceOf } from "#test/shell/app.ts";
import { notesClient } from "#test/shell/client/notes.tsx";
import { keepsOpeningNotes, openNotes } from "#test/shell/client/openNotes.tsx";
import { startPhone } from "#test/shell/client/startPhone.tsx";
import { nativeApp } from "#test/shell/nativeApp.ts";
import { migrations } from "#test/shell/notes.ts";
import { openHost, PASSWORD, SharedHost } from "#test/shell/openHost.ts";

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

// What the host reads, which runs where there is no page.
const DECLARED = nativeApp();

export const nativeShell = storyKit({
	around: withControlledDate,
	clock: DateTime.makeUnsafe("2026-10-14T12:00:00.000Z"),
	create: (): Shell => ({ app: nativeApp() }),
	inspect: ({ phone }) => ({ bars: phone?.bars(), html: document.body.innerHTML, path: window.location.href }),
	layer: Layer.effect(SharedHost, openHost(DECLARED)).pipe(
		Layer.provideMerge(
			makePostgresTestLayer({
				migrations: { ...migrations, components: [rateLimitWindows, pgBossSchema(), pushTables], lockTimeout: "5 seconds" },
				url: testDatabase.url,
			}),
		),
	),
	name: "installed notes app",
	runIf: testDatabase,
	stages: ["page", "phone"],
	verbs: (shell, story) => {
		function screen() {
			return phoneOf(shell).driver(story.tell);
		}
		function outcomeOf<R>(starting: Effect.Effect<void, NativeFailed, R>) {
			return starting.pipe(
				Effect.as("started"),
				Effect.catchTag("NativeFailed", ({ message }) => Effect.succeed(message)),
			);
		}
		function passesTimer(duration: Duration.Input) {
			return Effect.andThen(untilTimer(duration), TestClock.adjust(duration));
		}
		function dialogs() {
			return [...document.querySelectorAll("dialog[open], [data-open='true']")].map((dialog) => dialog.getAttribute("aria-label"));
		}
		const settles = Effect.suspend(() => screen().settle());
		const steps = phoneSteps(shell, story.tell);
		function phoneActs<R>(line: string, action: Effect.Effect<void, never, R>) {
			story.tell(line);
			return phoneOf(shell).happens(action);
		}
		return {
			...steps,
			bars: () => Effect.sync(() => phoneOf(shell).bars()),
			barsBackground: () => Effect.sync(() => phoneOf(shell).barsBackground()),
			canStart: () => {
				story.tell("the person opens the app");
				return outcomeOf(phoneOf(shell).opens());
			},
			canStartDuringSilence: Effect.fnUntraced(function* () {
				story.tell("the person opens the app and waits ten seconds for the silent plugin");
				const starting = yield* Effect.forkScoped(outcomeOf(phoneOf(shell).opens()));
				yield* withLive(Effect.timeout(silenceOf(shell).asked, "3 seconds"));
				yield* TestClock.adjust("10 seconds");
				return yield* Fiber.join(starting);
			}),
			canStartInBrowser: () => {
				story.tell("someone opens the phone's page in a browser");
				return outcomeOf(Effect.scoped(startPhone(shell.app)));
			},
			canStartWithinSeconds: Effect.fnUntraced(function* (seconds: number, atTheEnd: Effect.Effect<void> = Effect.void) {
				story.tell(`the person opens the app, which asks for its login again and again for ${seconds} seconds`);
				const starting = yield* Effect.forkScoped(outcomeOf(phoneOf(shell).opens()));
				for (let quarter = 1; quarter <= seconds * 4; quarter += 1) {
					yield* untilTimer("250 millis");
					yield* quarter === seconds * 4 ? atTheEnd : Effect.void;
					yield* TestClock.adjust("250 millis");
				}
				return yield* Fiber.join(starting);
			}),
			canStartWithSlowStorage: Effect.fnUntraced(function* () {
				story.tell("the person opens the app, and the phone's storage takes 600 milliseconds for each answer");
				yield* phoneOf(shell).slowsStorage("600 millis");
				const starting = yield* Effect.forkScoped(outcomeOf(phoneOf(shell).opens()));
				for (let reads = 1; reads <= 4; reads += 1) {
					yield* passesTimer("600 millis");
					yield* passesTimer("250 millis");
				}
				yield* passesTimer("600 millis");
				yield* untilTimer("600 millis");
				yield* phoneOf(shell).slowsStorage(undefined);
				yield* TestClock.adjust("600 millis");
				return yield* Fiber.join(starting);
			}),
			click: (name: string) => screen().click({ name, role: "button" }).pipe(Effect.andThen(settles)),
			dialogs: () => Effect.sync(dialogs),
			dialogUntilBack: Effect.fnUntraced(function* (button: string) {
				yield* screen().click({ name: button, role: "button" });
				yield* settles;
				const opened = dialogs();
				yield* steps.pressesBack();
				return { left: dialogs(), opened };
			}),
			findsText: (text: RegExp | string) => screen().findText(text).pipe(Effect.asVoid),
			follow: (name: string) => screen().click({ name, role: "link" }).pipe(Effect.andThen(settles)),
			heading: () => Effect.sync(() => document.querySelector("h1")?.textContent),
			hostNamed: () => Effect.sync(() => namedHost()?.origin),
			inFront: () => Effect.sync(() => phoneOf(shell).inFront()),
			keepsLogin: () => Effect.sync(() => phoneOf(shell).savedLogin() !== undefined),
			listening: () => Effect.sync(() => phoneOf(shell).listening().toSorted()),
			locksStorage: (locked: boolean) => phoneOf(shell).locksStorage(locked),
			loginLeavesPhone: () => Effect.sync(() => phoneOf(shell).loginLeavesPhone()),
			notes: () => Effect.sync(() => [...document.querySelectorAll("li")].map((note) => note.textContent)),
			notifiedPhones: (name: string) => hostOf(shell).notifiedPhones(name),
			offered: () => Effect.sync(() => document.querySelector("aside") !== null),
			otherDeviceAdds: Effect.fnUntraced(function* (title: string) {
				story.tell(`another device adds the note ${title}`);
				yield* hostOf(shell).writeNote(title);
				yield* screen().sync();
			}),
			otherDeviceAddsUnannounced: (title: string) => {
				story.tell(`another device adds the note ${title}, and no news of it reaches this phone`);
				return hostOf(shell).writeNoteUnannounced(title);
			},
			pageFails: Effect.fnUntraced(function* (message: string) {
				story.tell(`the page reports the error "${message}"`);
				const { arrived, release } = yield* phoneOf(shell).holdsNextAnswer("/_platform/errors");
				yield* act(Effect.sync(() => void window.dispatchEvent(new ErrorEvent("error", { error: new Error(message), message }))));
				yield* withLive(Effect.timeout(arrived, "3 seconds"));
				yield* release;
			}),
			pageReachesHost: () => {
				story.tell("the page asks its host for the session");
				return Effect.tryPromise(() => fetch(`${shell.app.origin}/api/auth/get-session`, { credentials: "omit" })).pipe(
					Effect.match({ onFailure: () => "refused", onSuccess: ({ status }) => `answered ${status}` }),
				);
			},
			path: () => Effect.sync(() => `${window.location.pathname}${window.location.search}${window.location.hash}`),
			personAnswers: (answer: "allows" | "refuses") =>
				phoneActs(`the person ${answer} notifications`, shell.push?.personAnswers(answer) ?? Effect.die(new Error("No phone is installed"))),
			phoneTurns: (theme: "dark" | "light") => phoneActs(`the phone turns ${theme}`, phoneTheme(theme)),
			reinstalls: () => {
				story.tell("the person deletes the app, installs it again and opens it");
				return phoneOf(shell).reinstalls();
			},
			reloadsPage: () => {
				story.tell("the page loads again");
				return phoneOf(shell).reloadsPage();
			},
			reportsFromSession: () => Effect.sync(() => hostOf(shell).reportedErrors()),
			resumesOnSlowNetwork: Effect.fnUntraced(function* () {
				story.tell("the person comes back to the app, and the answer to its session check is slow");
				const { arrived, release } = yield* phoneOf(shell).holdsNextAnswer("/api/auth/get-session");
				yield* act(phoneOf(shell).resumes());
				yield* withLive(Effect.timeout(arrived, "3 seconds"));
				shell.slowAnswer = release;
			}),
			revokesSessions: (name: string) => {
				story.tell(`the host revokes ${name}'s sessions`);
				return hostOf(shell).revokeSessions(name);
			},
			sees: (heading: string) => screen().find({ name: heading, role: "heading" }).pipe(Effect.asVoid),
			setsBodyColor: (color: string) =>
				phoneActs(
					`the page gives its body the color ${color}`,
					Effect.sync(() => void document.body.setAttribute("style", `background-color: ${color}`)),
				),
			signsIn: Effect.fnUntraced(function* (name: string) {
				yield* screen().enter({ label: "Email" }, hostOf(shell).emailOf(name));
				yield* screen().enter({ label: "Password" }, PASSWORD);
				yield* screen().click({ name: "Sign in", role: "button" });
				yield* settles;
			}),
			signsOutWithTraces: Effect.fnUntraced(function* () {
				const { arrived, release } = yield* phoneOf(shell).holdsNextAnswer(BROWSER_TRACES_PATH);
				yield* screen().click({ name: "Sign out", role: "button" });
				story.tell("the page sends the traces of her session to the host");
				yield* withLive(Effect.timeout(arrived, "3 seconds"));
				yield* release;
				yield* settles;
			}),
			silenceEnds: () => {
				story.tell("the silent plugin answers after all");
				return silenceOf(shell).ends;
			},
			silences: Effect.fnUntraced(function* (plugin: "app" | "bars" | "storage") {
				story.tell(`the phone's ${plugin} plugin answers no call`);
				shell.silence = yield* phoneOf(shell).silences(plugin);
			}),
			slowAnswerArrives: () => phoneActs("the slow answer arrives", shell.slowAnswer ?? Effect.die(new Error("No answer is on its way"))),
			spoilsLogin: () => phoneOf(shell).spoilsLogin(),
			switches: () =>
				Effect.sync(() =>
					Object.fromEntries(
						[...document.querySelectorAll("[role=switch]")].map((shown) => [shown.getAttribute("aria-label"), shown.getAttribute("aria-checked")]),
					),
				),
			switchesTheme: (theme: "dark" | "light") =>
				phoneActs(
					`the page turns ${theme}`,
					Effect.sync(() => void document.documentElement.classList.toggle("dark", theme === "dark")),
				),
			transitionEnds: (css: string) =>
				Effect.andThen(
					inHead(`<style>${css}</style>`),
					phoneActs(
						`a transition of the page's body ends at ${css}`,
						Effect.sync(() => void document.body.dispatchEvent(new Event("transitionend", { bubbles: true }))),
					),
				),
			turns: (kind: string) => screen().click({ name: kind, role: "switch" }).pipe(Effect.andThen(settles)),
			webStorage: () => Effect.sync(() => JSON.stringify([{ ...window.localStorage }, { ...window.sessionStorage }])),
		};
	},
});

function inHead(html: string) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			document.head.insertAdjacentHTML("beforeend", html);
			return document.head.lastElementChild;
		}),
		(added) => Effect.sync(() => added?.remove()),
	);
}

export function pageStyle(what: string, css: string) {
	return nativeShell.trait("page", `the page ${what}`, () => Effect.asVoid(inHead(`<style>${css}</style>`)));
}

// The page decides its host when it loads, which is when the declaration is read.
export function developmentBuildFor(host: string) {
	return nativeShell.trait("page", `the app is a development build that sync wrote for ${host}`, function* (shell) {
		yield* loadDevelopmentPage(host);
		shell.app = nativeApp();
	});
}

interface Installed {
	readonly account?: string;
	readonly hostDeclares?: "another app";
	readonly link?: string;
	readonly login?: string;
	readonly notifications?: FakePushOptions["permission"];
	readonly opened?: boolean;
	readonly retries?: boolean;
}

export function installed(
	system: PhoneSystem,
	{ account, hostDeclares, link, login, notifications = "unasked", opened = true, retries = false }: Installed = {},
) {
	const keeps = login === undefined ? "with no login saved" : `with ${login}'s login saved`;
	const how = opened ? `opened ${link === undefined ? "from its icon" : `by the link ${link}`}` : "not opened yet";
	const knows = account === undefined ? "" : `, where ${account} has an account`;
	const declares = hostDeclares === undefined ? "" : ", whose auth declares another app's pages";
	return nativeShell.trait(
		"phone",
		`${system} has the notes app ${keeps}, ${how}; its host is running${knows}${declares}; notifications are ${notifications}`,
		function* (shell) {
			const host = yield* hostDeclares === undefined ? SharedHost : openHost({ ...DECLARED, origin: "https://other.example.com" });
			yield* host.beginsStory;
			shell.host = host;
			if (account !== undefined) {
				yield* host.register(account);
			}
			shell.push = fakePush({ permission: notifications });
			shell.phone = yield* installedPhone({
				app: DECLARED,
				client: () => connectionActivity(notesClient),
				host: host.url,
				link,
				login: login === undefined ? undefined : yield* host.credentialFor(login),
				parts: [shell.push],
				start: (client) => (retries ? keepsOpeningNotes(shell.app, client) : openNotes(shell.app, client)),
				system,
			});
			yield* olderWebView;
			if (opened) {
				yield* shell.phone.opens();
			}
		},
	);
}
