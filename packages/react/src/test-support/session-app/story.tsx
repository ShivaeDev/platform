import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Cause, Clock, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { TestClock } from "effect/testing";
import { activityScreenSignal, clientActivity, isClientIdle } from "@shivaedev/contract/clientActivity.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { expectCaughtError } from "@shivaedev/test-story/server/consoleErrorGuard.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type AppConnection, clientApp } from "#client/app.ts";
import { type ErrorReport, recordErrorReports } from "#test/errorReports.ts";
import type { PageAnswer } from "#test/native-page/visit.ts";
import type { Screen } from "#test/Screen.ts";
import { screenKit } from "#test/screenKit.ts";
import { authOwner, CHECKS, type Viewer } from "#test/session-app/authOwner.tsx";
import { type SessionBackend, sessionBackendProtocol } from "#test/session-app/backend.ts";
import { CAUGHT, faultVerbs } from "#test/session-app/faults.ts";
import { accountModule, brokenModule, countModule, crashingModule, diaryModule, notesModule, reportsModule } from "#test/session-app/modules.tsx";
import { type PageFault, PageFaultContext } from "#test/session-app/PageFaultContext.ts";
import { recordHeadings } from "#test/session-app/recordHeadings.ts";
import { ROUTINGS, type Routing, SITES } from "#test/session-app/sites.ts";

interface HostReports {
	readonly answered: readonly PageAnswer[];
	readonly logged: readonly { readonly message: string; readonly user: unknown }[];
}

interface State {
	readonly backend: SessionBackend;
	check?: () => void;
	readonly checkAnswers: (() => void)[];
	checks: number;
	readonly clock: Clock.Clock;
	connection?: AppConnection;
	readonly deletionAnswer: PromiseWithResolvers<"deleted" | "refused">;
	readonly errorReports: ErrorReport[];
	readonly fault: PageFault;
	readonly headings: string[];
	history?: RouterHistory | "browser";
	hostReports?: Effect.Effect<HostReports>;
	readonly nativeResumes: Set<() => void>;
	signedOut: boolean;
	readonly signOutResponse: PromiseWithResolvers<void>;
	stopped?: string;
	view?: Rendered;
	readonly visits: string[];
}

function opened(state: State) {
	if (state.view === undefined || state.connection === undefined || state.history === undefined) {
		throw new Error("No session app is open; give the story an opened trait");
	}
	const history = state.history;
	// An app given no history reads the browser's own, which its routers write through window.history.
	function location() {
		if (history !== "browser") {
			return history.location;
		}
		const { hash, pathname, search } = window.location;
		return { href: `${pathname}${search}${hash}`, pathname, search };
	}
	return { connection: state.connection, container: state.view.container, location };
}

function driver(state: State, screen: Screen, settledWhen?: typeof isClientIdle) {
	const { connection, container } = opened(state);
	return screen.driver(container, activityScreenSignal(clientActivity(connection), settledWhen));
}

function settled<A>(state: State, screen: Screen, action: () => Effect.Effect<A>, settledWhen?: typeof isClientIdle) {
	return Effect.suspend(action).pipe(Effect.andThen(Effect.suspend(() => driver(state, screen, settledWhen).settle())));
}

export const sessionApps = storyKit(
	screenKit(
		"a session app routing its client modules",
		(clock): State => ({
			backend: { almanacFails: true, count: 0, countReads: 0, diaryReads: 0, viewer: "", workspaceAnswers: [] },
			checkAnswers: [],
			checks: 0,
			clock,
			deletionAnswer: Promise.withResolvers(),
			errorReports: [],
			fault: { broken: true },
			headings: [],
			nativeResumes: new Set(),
			signedOut: false,
			signOutResponse: Promise.withResolvers<void>(),
			visits: [],
		}),
		(state, screen) => ({
			...faultVerbs(state, screen),
			appComesBack: () =>
				settled(state, screen, () =>
					screen.act("the native app comes back to the foreground", () => {
						for (const resume of state.nativeResumes) {
							resume();
						}
					}),
				),
			askToDeleteAccount: () => settled(state, screen, () => driver(state, screen).click({ name: "Delete account", role: "button" })),
			clock: () => Effect.sync(() => opened(state).container.querySelector('output[aria-label="Clock"]')?.textContent ?? "no clock"),
			count: () => Effect.sync(() => opened(state).container.querySelector('output[aria-label="Count"]')?.textContent ?? "no count"),
			countReads: () => Effect.sync(() => state.backend.countReads),
			deletionAnswers: (answer: "deleted" | "refused") =>
				settled(state, screen, () =>
					screen.act(`the delete request answers ${answer}`, () => {
						state.signedOut ||= answer === "deleted";
						state.deletionAnswer.resolve(answer);
					}),
				),
			diary: () => Effect.sync(() => opened(state).container.querySelector('output[aria-label="Diary"]')?.textContent ?? "no diary"),
			diaryReads: () => Effect.sync(() => state.backend.diaryReads),
			errorReports: () => Effect.sync(() => [...state.errorReports]),
			failure: () => Effect.sync(() => [...opened(state).container.querySelectorAll("[role='alert']")].map((alert) => alert.textContent)),
			follow: (link: string) => settled(state, screen, () => driver(state, screen).click({ name: link, role: "link" })),
			goesBack: () =>
				settled(state, screen, () =>
					screen.act("the visitor goes back", () => {
						const history = state.history;
						if (history === "browser" || history === undefined) {
							window.history.back();
						} else {
							history.back();
						}
					}),
				),
			goesForward: () =>
				settled(state, screen, () =>
					screen.act("the visitor goes forward", () => {
						const history = state.history;
						if (history === "browser" || history === undefined) {
							window.history.forward();
						} else {
							history.forward();
						}
					}),
				),
			heading: () => Effect.sync(() => opened(state).container.querySelector("h1")?.textContent ?? "no heading"),
			headingsShown: () => Effect.sync(() => [...state.headings]),
			hostReports: () => state.hostReports ?? Effect.die("No host is open; give the story the bundledApp trait"),
			location: () => Effect.sync(() => opened(state).location().href),
			minutePasses: () =>
				settled(state, screen, () =>
					screen.act("a minute passes", () => Effect.runPromise(TestClock.adjust("1 minute").pipe(Effect.provideService(Clock.Clock, state.clock)))),
				),
			notices: () => Effect.sync(() => [...opened(state).container.querySelectorAll("[data-notice]")].map((notice) => notice.textContent)),
			pageSaw: () => Effect.sync(() => opened(state).container.querySelector("[data-page-saw]")?.textContent ?? "no page"),
			path: () => Effect.sync(() => opened(state).location().pathname),
			pressRenderAgain: () => settled(state, screen, () => driver(state, screen).click({ name: "Render again", role: "button" })),
			pressRetry: () => settled(state, screen, () => driver(state, screen).click({ name: "Retry", role: "button" }), isClientIdle),
			pressTryAgain: () => settled(state, screen, () => driver(state, screen).click({ name: "Try again", role: "button" })),
			returnTo: () => Effect.sync(() => new URLSearchParams(opened(state).location().search).get("returnTo") ?? "none"),
			serverEndsSession: () =>
				screen.act("the server ends the session, and nothing has checked it yet", () => {
					state.signedOut = true;
				}),
			sessionCheckAnswers: () =>
				settled(state, screen, () =>
					screen.act("the session check in flight answers", () => {
						for (const give of state.checkAnswers.splice(0)) {
							give();
						}
					}),
				),
			sessionCheckFindsGrantsRevoked: () =>
				settled(state, screen, () =>
					screen.act("a session check finds the viewer's grants revoked", () => {
						state.check?.();
					}),
				),
			sessionCheckFindsItEnded: () =>
				settled(state, screen, () =>
					screen.act("the server has ended the session, and a session check finds it gone", () => {
						state.signedOut = true;
						state.check?.();
					}),
				),
			sessionChecks: () => Effect.sync(() => state.checks),
			shelled: () => Effect.sync(() => opened(state).container.querySelector("[data-shell]") !== null),
			shellFirstWorkspace: () =>
				Effect.sync(() => opened(state).container.querySelector("[data-shell] [data-workspace]")?.getAttribute("data-first-workspace") ?? "no shell"),
			shellHeading: () => Effect.sync(() => opened(state).container.querySelector("[data-shell] h1")?.textContent ?? "no heading in the shell"),
			shellText: () => Effect.sync(() => opened(state).container.querySelector("[data-shell]")?.textContent ?? "no shell"),
			signIn: () => settled(state, screen, () => driver(state, screen).click({ name: "Sign in", role: "button" })),
			signOut: () => driver(state, screen).click({ name: "Sign out", role: "button" }),
			signOutSucceeds: () =>
				settled(state, screen, () =>
					screen.act("the auth owner ends the session and its sign-out request succeeds", () => {
						state.signedOut = true;
						state.signOutResponse.resolve();
					}),
				),
			stopped: () => Effect.sync(() => state.stopped ?? "the app did not stop"),
			// Each path the app moved to after it opened, so a landing that took two moves shows both.
			visits: () => Effect.sync(() => [...state.visits]),
			workspace: () =>
				Effect.sync(() => opened(state).container.querySelector("[data-shell] [data-workspace]")?.textContent ?? "no workspace in the shell"),
		}),
	),
);

function storyClockRuntime(clock: Clock.Clock) {
	const runtime = Atom.context({ memoMap: Layer.makeMemoMapUnsafe() });
	runtime.addGlobalLayer(Layer.succeed(Clock.Clock, clock));
	return runtime;
}

export function openedAt(
	path: string,
	viewer?: Viewer,
	options: {
		readonly caught?: keyof typeof CAUGHT;
		readonly checkAnswers?: keyof typeof CHECKS;
		readonly checkedBy?: "the package's session check";
		readonly history?: "the browser's own";
		readonly routing?: Routing;
		readonly site?: keyof typeof SITES;
	} = {},
) {
	const routing = options.routing ?? "no routing options";
	const site = SITES[options.site ?? "only its own home"];
	const pages = options.site === undefined ? "" : `, ${options.site}`;
	const checked = options.checkAnswers === undefined ? "" : CHECKS[options.checkAnswers];
	const caught = options.caught === undefined ? "" : `, where React catches ${options.caught}`;
	const browser = options.history === undefined ? "" : ", passing it no history so it reads the browser's own";
	const owner = options.checkedBy === undefined ? "" : `, whose auth owner is ${options.checkedBy}`;
	const line = `${viewer ?? "a signed-out visitor"} opens an app with ${routing} at ${path}${pages}${browser}${checked}${caught}${owner}`;
	return sessionApps.trait("screen", line, function* ({ screen, state }) {
		state.backend.count = 3;
		state.backend.workspaceAnswers.push(...("workspace" in site ? site.workspace : []));
		const app = clientApp([accountModule, brokenModule, countModule, crashingModule, diaryModule, notesModule, reportsModule, ...site.modules], {
			protocol: sessionBackendProtocol(state.backend),
			runtime: storyClockRuntime(state.clock),
			url: "memory://session-app",
		});
		const recorded = {
			...app,
			connect: (session: unknown, registry: Parameters<typeof app.connect>[1]) => {
				state.connection = app.connect(session, registry);
				return state.connection;
			},
		};
		yield* recordErrorReports(state.errorReports);
		const signOut = Atom.fn<void>()(() => Effect.promise(() => state.signOutResponse.promise));
		if (options.history === undefined) {
			state.history = createMemoryHistory({ initialEntries: [path] });
		} else {
			state.history = "browser";
			yield* Effect.acquireRelease(
				Effect.sync(() => window.history.replaceState(null, "", path)),
				() => Effect.sync(() => window.history.replaceState(null, "", "/")),
			);
		}
		const deleteAccount = Effect.promise(() => state.deletionAnswer.promise).pipe(
			Effect.flatMap((answer) => (answer === "refused" ? Effect.fail("The password is incorrect.") : Effect.void)),
		);
		const node = authOwner(state, viewer, options, {
			app: recorded,
			deleteAccount,
			history: state.history === "browser" ? undefined : state.history,
			home: site.home,
			routing: ROUTINGS[routing].routing,
			signOut,
		});
		const open = screen.open(
			<PageFaultContext value={state.fault}>{node}</PageFaultContext>,
			options.caught === undefined ? undefined : { onCaughtError: yield* expectCaughtError(CAUGHT[options.caught]) },
		);
		if ("stops" in site) {
			yield* open.pipe(
				Effect.catchCause((cause) =>
					Effect.sync(() => {
						const error = Cause.squash(cause);
						state.stopped = error instanceof Error ? error.message : String(error);
					}),
				),
			);
			return;
		}
		state.view = yield* open;
		yield* driver(state, screen).settle();
		yield* recordHeadings(state.view.container, state.headings);
		const history = state.history;
		if (history === "browser") {
			return;
		}
		yield* Effect.acquireRelease(
			Effect.sync(() =>
				history.subscribe(({ location }) => {
					if (location.pathname !== (state.visits.at(-1) ?? path.split(/[?#]/u)[0])) {
						state.visits.push(location.pathname);
					}
				}),
			),
			(unsubscribe) => Effect.sync(unsubscribe),
		);
	});
}
