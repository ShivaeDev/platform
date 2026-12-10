import { createMemoryHistory, createRoute, type RouterHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { Permission } from "@shivaedev/access/permission.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { type Rendered, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { adminApp, adminScreen } from "#client/adminApp.ts";
import { ReadJobs, ReadUsers } from "#permissions.ts";
import { AdminHome } from "#test/AdminHome.tsx";
import { AdminShell } from "#test/AdminShell.tsx";
import { NotFound } from "#test/NotFound.tsx";
import { Jobs, Users } from "#test/pages.ts";

const VIEWERS = {
	"a signed-out visitor": null,
	"alice, who may read jobs and users": [ReadJobs, ReadUsers],
	"bob, who may read users": [ReadUsers],
	"carol, who may read neither": [],
	"dave, who may read jobs": [ReadJobs],
} satisfies Record<string, readonly Permission[] | null>;

export type AdminViewer = keyof typeof VIEWERS;

interface State {
	history?: RouterHistory;
	shellBefore?: Element | null;
	view?: Rendered;
}

function openApp(state: State) {
	if (state.view === undefined || state.history === undefined) {
		throw new Error("No app is open; give the story the opened trait");
	}
	return { container: state.view.container, history: state.history };
}

// The router resolves redirects, guards and lazy matches over several turns, so the screen settles before it is read.
function settle(state: State, tell: (line: string) => void) {
	return Effect.suspend(() =>
		screenDriver({
			act: async (action) => {
				await reactAct(action);
			},
			pending: () => false,
			root: openApp(state).container,
			tell,
		}).settle(),
	);
}

function shellOf(state: State) {
	return openApp(state).container.querySelector('[data-admin-shell="true"]');
}

const jobsModule = clientModule({}, () => ({}), {
	admin: [adminScreen(Jobs, () => ({ component: () => <h1>Failed jobs</h1>, detail: { component: () => <h1>One job</h1> } }))],
});

const usersModule = clientModule({}, () => ({}), { admin: [adminScreen(Users, () => ({ component: () => <h1>Every user</h1> }))] });

export const adminAreas = storyKit({
	create: (): State => ({}),
	name: "an app's admin area",
	stages: ["screen"],
	verbs: (state, story) => ({
		follow: (link: string) =>
			Effect.gen(function* () {
				story.tell(`the viewer follows ${link}`);
				const { container } = openApp(state);
				const anchor = [...container.querySelectorAll("nav a")].find((candidate) => candidate.textContent === link);
				if (!(anchor instanceof HTMLElement)) {
					throw new Error(`No admin link named ${link}`);
				}
				state.shellBefore = shellOf(state);
				yield* Effect.promise(() => reactAct(async () => anchor.click()));
				yield* settle(state, story.tell);
			}),
		heading: () => Effect.sync(() => openApp(state).container.querySelector("h1")?.textContent ?? "no heading"),
		homeLinks: () =>
			Effect.sync(() => [...openApp(state).container.querySelectorAll("ul[aria-label='Admin pages'] li")].map((item) => item.textContent)),
		location: () => Effect.sync(() => openApp(state).history.location.pathname),
		navigation: () => Effect.sync(() => [...openApp(state).container.querySelectorAll("nav a")].map((link) => link.textContent)),
		returnTo: () => Effect.sync(() => new URLSearchParams(openApp(state).history.location.search).get("returnTo") ?? "none"),
		shellReplaced: () => Effect.sync(() => state.shellBefore === undefined || shellOf(state) !== state.shellBefore),
		title: () => Effect.sync(() => openApp(state).container.querySelector('output[aria-label="Admin title"]')?.textContent ?? "no shell"),
	}),
});

const homeModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: AdminHome, getParentRoute: () => root, path: "/" }),
		createRoute({ component: () => <h1>Sign in</h1>, getParentRoute: () => root, path: "/sign-in", staticData: { signedOut: true } }),
	],
}));

function opened(path: string, viewer: AdminViewer, area: boolean) {
	const modules = [homeModule, jobsModule, usersModule];
	const mounted = area ? [...modules, adminApp({ modules, shell: AdminShell })] : modules;
	const where = area
		? "an app whose jobs module lists the jobs page and whose users module, after it, lists the users page"
		: "an app that mounts no admin area";
	return adminAreas.trait("screen", `${viewer} opens ${path} in ${where}`, function* (state) {
		const app = clientApp(mounted, { url: "memory://admin-area" });
		const permissions = VIEWERS[viewer];
		const session = permissions === null ? null : { user: { id: viewer, permissions } };
		const history = createMemoryHistory({ initialEntries: [path] });
		state.history = history;
		const signOut = Atom.fn<void>()(() => Effect.void);
		state.view = yield* render(
			<SessionApp app={app} auth={{ signOut }} history={history} notFound={NotFound} recheck={() => undefined} session={session} />,
		);
		yield* settle(state, () => undefined);
	});
}

export function openedAt(path: string, viewer: AdminViewer) {
	return opened(path, viewer, true);
}

export function openedWithoutArea(path: string, viewer: AdminViewer) {
	return opened(path, viewer, false);
}
