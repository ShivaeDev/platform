import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Cause, Clock, Effect, Layer, Predicate } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { TestClock } from "effect/testing";
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { isForbidden } from "@shivaedev/errors/taxonomy.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type AppConnection, clientApp } from "#client/app.ts";
import type { ClientModule, SessionUser } from "#client/module.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import { type Screen, screenWarnings } from "#test/Screen.ts";
import { screenKit } from "#test/screenKit.ts";
import { type SessionBackend, sessionBackendProtocol } from "#test/session-app/backend.ts";
import { Host } from "#test/session-app/Host.tsx";
import {
	accountModule,
	brokenModule,
	clockModule,
	countHomeModule,
	countModule,
	countShellModule,
	deskModule,
	diaryModule,
	guardedMarketingModule,
	journalModule,
	marketingModule,
	notesModule,
	pathlessHomeModule,
	ReadReports,
	reportsModule,
	signedInHomeModule,
	workspaceShellModule,
} from "#test/session-app/modules.tsx";
import { recordHeadings } from "#test/session-app/recordHeadings.ts";
import { NotFound } from "#test/session-app/screens.tsx";

interface State {
	readonly backend: SessionBackend;
	readonly caught: string[];
	check?: () => void;
	checks: number;
	readonly clock: Clock.Clock;
	connection?: AppConnection;
	readonly deletionAnswer: PromiseWithResolvers<"deleted" | "refused">;
	readonly headings: string[];
	history?: RouterHistory | "browser";
	signedOut: boolean;
	readonly signOutResponse: PromiseWithResolvers<void>;
	stopped?: string;
	view?: Rendered;
	readonly visits: string[];
}

const VIEWERS = {
	alice: { user: { id: "alice", permissions: [] } },
	"alice, who may read reports": { user: { id: "alice", permissions: [ReadReports] } },
} satisfies Record<string, SessionUser>;

type Viewer = keyof typeof VIEWERS;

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

function driver(state: State, screen: Screen) {
	const { connection, container } = opened(state);
	return screen.driver(container, activityScreenSignal(clientActivity(connection)));
}

function settled<A>(state: State, screen: Screen, action: () => Effect.Effect<A>) {
	return Effect.suspend(action).pipe(Effect.andThen(Effect.suspend(() => driver(state, screen).settle())));
}

export const sessionApps = storyKit(
	screenKit(
		"a session app routing its client modules",
		(clock): State => ({
			backend: { count: 0, countReads: 0, diaryReads: 0, viewer: "", workspaceAnswers: [] },
			caught: [],
			checks: 0,
			clock,
			deletionAnswer: Promise.withResolvers(),
			headings: [],
			signedOut: false,
			signOutResponse: Promise.withResolvers<void>(),
			visits: [],
		}),
		(state, screen) => ({
			askToDeleteAccount: () => settled(state, screen, () => driver(state, screen).click({ name: "Delete account", role: "button" })),
			caughtByApp: () => Effect.sync(() => [...state.caught]),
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
			failure: () => Effect.sync(() => [...opened(state).container.querySelectorAll("[role='alert']")].map((alert) => alert.textContent)),
			follow: (link: string) => settled(state, screen, () => driver(state, screen).click({ name: link, role: "link" })),
			heading: () => Effect.sync(() => opened(state).container.querySelector("h1")?.textContent ?? "no heading"),
			headingsShown: () => Effect.sync(() => [...state.headings]),
			location: () => Effect.sync(() => opened(state).location().href),
			minutePasses: () =>
				settled(state, screen, () =>
					screen.act("a minute passes", () => Effect.runPromise(TestClock.adjust("1 minute").pipe(Effect.provideService(Clock.Clock, state.clock)))),
				),
			pageSaw: () => Effect.sync(() => opened(state).container.querySelector("[data-page-saw]")?.textContent ?? "no page"),
			path: () => Effect.sync(() => opened(state).location().pathname),
			pressRetry: () => settled(state, screen, () => driver(state, screen).click({ name: "Retry", role: "button" })),
			returnTo: () => Effect.sync(() => new URLSearchParams(opened(state).location().search).get("returnTo") ?? "none"),
			sessionCheckFindsItEnded: () =>
				settled(state, screen, () =>
					screen.act("the server has ended the session, and a session check finds it gone", () => {
						state.signedOut = true;
						state.check?.();
					}),
				),
			sessionChecks: () => Effect.sync(() => state.checks),
			shelled: () => Effect.sync(() => opened(state).container.querySelector("[data-shell]") !== null),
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

const ROUTINGS = {
	"a sign-in page at /login": { signIn: "/login" },
	"its own not-found page": { notFound: NotFound },
	"no routing options": {},
	"refused routes hidden behind its not-found page": { hidden: true, notFound: NotFound },
	"refused routes hidden with no not-found page of its own": { hidden: true },
	"route errors reported to the app": {},
} satisfies Record<string, SessionRouting>;

type Routing = keyof typeof ROUTINGS;

const SITES = {
	"a clock page that reads no contract": { home: true, modules: [clockModule] },
	"a home that needs a session": { home: false, modules: [signedInHomeModule] },
	"a home that needs a session and loads the count": { home: false, modules: [countHomeModule] },
	"a journal layout with an index page and an entry page": { home: true, modules: [journalModule] },
	"a marketing home and a module home that needs a session": { home: false, modules: [marketingModule, signedInHomeModule] },
	"a marketing home and a module home under a pathless signed-in layout": { home: false, modules: [marketingModule, pathlessHomeModule] },
	"a marketing home and an about page but no home of its own": { home: false, modules: [marketingModule] },
	"a marketing home at / and an about page": { home: true, modules: [marketingModule] },
	"a marketing page that asks for a session": { home: true, modules: [guardedMarketingModule], stops: true },
	"a shell that reads the workspace": { home: true, modules: [workspaceShellModule] },
	"a shell whose first workspace read fails": { home: true, modules: [workspaceShellModule], workspace: ["InternalServerError"] },
	"only its own home": { home: true, modules: [] },
	"two journal modules that each serve a layout and its index page": { home: true, modules: [journalModule, journalModule], stops: true },
	"two modules that declare the shell's data": { home: true, modules: [workspaceShellModule, countShellModule], stops: true },
	"two modules that serve the same paths": { home: true, modules: [deskModule], stops: true },
} satisfies Record<string, { home: boolean; modules: readonly ClientModule[]; stops?: true; workspace?: SessionBackend["workspaceAnswers"] }>;

const CAUGHT = {
	"a broken screen": (error: unknown) => error instanceof Error && error.message === "Broken screen",
	forbidden: isForbidden,
	"the shell's failed read": (error: unknown) => Predicate.isTagged(error, "InternalServerError"),
};

export function openedAt(
	path: string,
	viewer?: Viewer,
	options: {
		readonly caught?: keyof typeof CAUGHT;
		readonly checkAnswers?: "signed out";
		readonly history?: "the browser's own";
		readonly routing?: Routing;
		readonly site?: keyof typeof SITES;
	} = {},
) {
	const routing = options.routing ?? "no routing options";
	const site = SITES[options.site ?? "only its own home"];
	const pages = options.site === undefined ? "" : `, ${options.site}`;
	const checked = options.checkAnswers === undefined ? "" : ", and every session check answers signed out";
	const caught = options.caught === undefined ? "" : `, where React catches ${options.caught}`;
	const browser = options.history === undefined ? "" : ", passing it no history so it reads the browser's own";
	const line = `${viewer ?? "a signed-out visitor"} opens an app with ${routing} at ${path}${pages}${browser}${checked}${caught}`;
	return sessionApps.trait("screen", line, function* ({ screen, state }) {
		state.backend.count = 3;
		state.backend.workspaceAnswers.push(...("workspace" in site ? site.workspace : []));
		const app = clientApp([accountModule, brokenModule, countModule, diaryModule, notesModule, reportsModule, ...site.modules], {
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
		const reported: SessionRouting =
			routing === "route errors reported to the app"
				? {
						onCatch: (error) => {
							state.caught.push(error instanceof Error ? error.message : "a thrown value that is not an Error");
						},
					}
				: ROUTINGS[routing];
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
		const open = screen.open(
			<Host
				answer={() => (state.signedOut || options.checkAnswers !== undefined ? null : VIEWERS.alice)}
				app={recorded}
				checks={(check) => {
					state.check = check;
				}}
				countCheck={() => {
					state.checks += 1;
				}}
				deleteAccount={Effect.promise(() => state.deletionAnswer.promise).pipe(
					Effect.flatMap((answer) => (answer === "refused" ? Effect.fail("The password is incorrect.") : Effect.void)),
				)}
				history={state.history === "browser" ? undefined : state.history}
				home={site.home}
				initial={viewer === undefined ? null : VIEWERS[viewer]}
				routing={reported}
				signOut={signOut}
			/>,
			options.caught === undefined ? undefined : { onCaughtError: screenWarnings.expectCaughtError(CAUGHT[options.caught]) },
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
