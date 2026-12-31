import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { authSession } from "@shivaedev/client/authSession.ts";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { areaByReact } from "#test/areaByReact.tsx";
import { drawnBy } from "#test/drawnBy.ts";
import { rememberedSession } from "#test/rememberedSession.ts";
import { type Person, TEAM } from "#test/team.ts";
import { areaByEffect } from "#test/ui/areaByEffect.ts";

const drawsArea = drawnBy === "react" ? areaByReact : areaByEffect;

const visit = Effect.fnUntraced(function* (person: Person, path: string, hasArea: boolean) {
	const session = person === "the visitor" ? null : rememberedSession(person, `${person}'s session`, TEAM[person]);
	yield* Effect.addFinalizer(() => forgetSession);
	const signOut = Atom.fn<void>()(() => Effect.void);
	const { container, history } = yield* drawsArea({ actions: { signOut }, session: authSession(Effect.succeed(session)) }, path, hasArea);
	// The router resolves redirects, guards and lazy matches over several turns, so the screen settles before it is read.
	const driver = screenDriver({ act: reactAct, pending: () => container.querySelector("h1") === null, root: container, tell: () => undefined });
	yield* driver.settle();
	return { container, driver, history, shell: shellOf(container) };
});
type Visit = Effect.Success<ReturnType<typeof visit>>;

function menuIn(container: HTMLElement) {
	const menu = container.querySelector<HTMLElement>('nav[aria-label="Administration"]');
	if (menu === null) {
		throw new Error("The page has no menu");
	}
	return menu;
}

function shellOf(container: HTMLElement) {
	return container.querySelector('nav[aria-label="Administration"]');
}

function headingOf(container: HTMLElement) {
	return [...container.querySelectorAll("h1, h2")].map(({ textContent }) => textContent).join(": ") || "no heading";
}

function textsOf(container: HTMLElement, selector: string) {
	return [...container.querySelectorAll(selector)].map((element) => element.textContent);
}

function pageOf({ container, history, shell }: Visit) {
	return {
		heading: headingOf(container),
		links: textsOf(container, "nav a"),
		sameShell: shellOf(container) === shell,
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
			if (open === undefined) {
				return yield* Effect.die(`${person} has no page open`);
			}
			yield* open.driver.within(menuIn(open.container)).click({ name: link, role: "link" });
			yield* open.driver.settle();
			return pageOf(open);
		}),
		landsOn: (person: Person, path: string) => {
			story.tell(`${person} opens ${path}`);
			return Effect.scoped(Effect.map(visit(person, path, true), (open) => `${headingOf(open.container)} at ${open.history.location.href}`));
		},
		menuOf: (person: Person, app: "an app with an admin area" | "an app without one" = "an app with an admin area") => {
			story.tell(`${person} opens the home page of ${app}, whose own menu links to the admin pages`);
			return Effect.scoped(
				Effect.map(visit(person, "/", app === "an app with an admin area"), ({ container }) =>
					textsOf(container, "ul[aria-label='Admin pages'] li, nav[aria-label='Admin pages'] a"),
				),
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
