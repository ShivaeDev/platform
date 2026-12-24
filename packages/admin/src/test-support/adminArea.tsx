import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { authSession } from "@shivaedev/react/client/authSession.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { type Rendered, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { adminApp, adminScreen } from "#client/adminApp.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { Access } from "#test/Access.ts";
import { homeModule } from "#test/homeModule.tsx";
import { NotFound } from "#test/NotFound.tsx";
import { tasksScreen } from "#test/tasksScreen.tsx";
import { type Person, TEAM } from "#test/team.ts";
import { UsersPage } from "#users/Page.ts";

const errorsScreen = adminScreen(ErrorsPage, () => ({ component: () => <h2>Every error</h2> }));
const jobsScreen = adminScreen(JobsPage, () => ({ component: () => <h2>Every job</h2> }));
const usersScreen = adminScreen(UsersPage, () => ({
	component: () => <h2>Every user</h2>,
	detail: { component: () => <h2>One user</h2> },
}));
const overviewScreen = adminScreen(OverviewPage, () => ({ component: () => <h2>Every number</h2> }));
const adminModule = adminApp({ screens: [usersScreen, overviewScreen, tasksScreen, jobsScreen, errorsScreen] });

interface Visit {
	readonly history: RouterHistory;
	readonly shell: Element | null;
	readonly view: Rendered;
}

// The router resolves redirects, guards and lazy matches over several turns, so the screen settles before it is read.
function settle({ container }: Rendered) {
	return screenDriver({
		act: async (action) => {
			await reactAct(action);
		},
		pending: () => false,
		root: container,
		tell: () => undefined,
	}).settle();
}

function shellOf({ container }: Rendered) {
	return container.querySelector('nav[aria-label="Administration"]');
}

const visit = Effect.fnUntraced(function* (person: Person, path: string, area: boolean) {
	const app = clientApp(area ? [homeModule, adminModule] : [homeModule], { url: "memory://admin-area" });
	const session =
		person === "the visitor"
			? null
			: {
					session: { expiresAt: new Date(8.64e15), id: `${person}'s session` },
					user: { email: `${person}@team.example`, emailVerified: true, id: person, name: person, permissions: Access.grants(TEAM[person]) },
				};
	const history = createMemoryHistory({ initialEntries: [path] });
	const signOut = Atom.fn<void>()(() => Effect.void);
	const view = yield* render(
		<SessionApp app={app} auth={{ signOut }} history={history} notFound={NotFound} session={authSession(Effect.succeed(session))} />,
	);
	yield* settle(view);
	return { history, shell: shellOf(view), view };
});

function headingOf({ container }: Rendered) {
	return [...container.querySelectorAll("h1, h2")].map(({ textContent }) => textContent).join(": ") || "no heading";
}

function textsOf({ container }: Rendered, selector: string) {
	return [...container.querySelectorAll(selector)].map((element) => element.textContent);
}

function pageOf({ history, shell, view }: Visit) {
	return {
		heading: headingOf(view),
		links: textsOf(view, "nav a"),
		sameShell: shellOf(view) === shell,
		url: history.location.href,
	};
}

export const adminArea = storyKit({
	create: () => ({ visits: new Map<Person, Visit>() }),
	name: "an app's admin area in the browser",
	stages: [],
	verbs: ({ visits }, story) => ({
		follows: Effect.fnUntraced(function* (person: Person, link: string) {
			story.tell(`${person} follows ${link}`);
			const open = visits.get(person);
			const anchor = [...(open?.view.container.querySelectorAll("nav a") ?? [])].find((candidate) => candidate.textContent === link);
			if (open === undefined || !(anchor instanceof HTMLElement)) {
				return yield* Effect.die(`${person} sees no admin link named ${link}`);
			}
			yield* Effect.promise(() => reactAct(async () => anchor.click()));
			yield* settle(open.view);
			return pageOf(open);
		}),
		landsOn: (person: Person, path: string) => {
			story.tell(`${person} opens ${path}`);
			return Effect.scoped(Effect.map(visit(person, path, true), (open) => `${headingOf(open.view)} at ${open.history.location.href}`));
		},
		menuOf: (person: Person, app: "an app with an admin area" | "an app without one" = "an app with an admin area") => {
			story.tell(`${person} opens the home page of ${app}, whose own menu links to the admin pages`);
			return Effect.scoped(
				Effect.map(visit(person, "/", app === "an app with an admin area"), ({ view }) => textsOf(view, "ul[aria-label='Admin pages'] li")),
			);
		},
		opens: Effect.fnUntraced(function* (person: Person, path: string) {
			story.tell(`${person} opens ${path}`);
			const open = yield* visit(person, path, true);
			visits.set(person, open);
			return pageOf(open);
		}),
	}),
});
