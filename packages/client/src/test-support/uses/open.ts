import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { componentWork } from "@shivaedev/test-kits/ui/adapters/componentWork.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { authSession } from "#authSession.ts";
import { type Person, sessionOf } from "#test/shelf/people.ts";
import { startedRoot } from "#test/uses/adapters/startedRoot.ts";
import { usesApp } from "#test/uses/app.ts";
import { appVerbs } from "#test/uses/appVerbs.ts";
import { resetDb } from "#test/uses/db.ts";
import { host } from "#test/uses/host/host.ts";

// These screens under the real `sessionApp`, for Ada who is signed in, beside the one fake host.
export const openUses = Effect.gen(function* () {
	resetDb();
	host.clear();
	yield* appVerbs.isRepaired();
	const work = yield* componentWork;
	const who: { name: "Ada" | "Bob" | null } = { name: "Ada" };
	const session = authSession(Effect.sync(() => (who.name === null ? null : sessionOf(who.name, false))));
	const page: {
		close?: Effect.Effect<void>;
		container?: HTMLElement;
		href?: () => string;
		go?: (steps: number) => void;
		registry?: AtomRegistry.AtomRegistry;
		root?: HTMLElement;
	} = {};
	const atom = Atom.transform(session.atom, (get) => {
		page.registry = get.registry;
		return get(session.atom);
	});
	const app = usesApp({ actions: { signOut: Atom.fn<void>()(() => Effect.void) }, session: { ...session, atom } });
	yield* Effect.addFinalizer(() => forgetSession);
	return {
		becomes: (name: "Ada" | "Bob" | null) =>
			Effect.suspend(() => {
				who.name = name;
				return Effect.promise(() =>
					work.act(() => {
						globalThis.dispatchEvent(new Event("visibilitychange"));
						return Promise.resolve();
					}),
				);
			}),
		// The device finds somebody else signed in, or nobody, as after a sign-out in another tab.
		holds: (person: Person | null) =>
			Effect.suspend(() => {
				who.name = person;
				return page.registry === undefined ? Effect.void : Effect.provideService(session.refresh, AtomRegistry.AtomRegistry, page.registry);
			}),
		loadsPage: Effect.fnUntraced(function* (person: Person, path: string) {
			yield* page.close ?? Effect.void;
			page.root?.remove();
			window.history.replaceState(null, "", path);
			page.root = startedRoot(person);
			return page.root.nextElementSibling?.textContent ?? "";
		}),
		opens: Effect.fnUntraced(function* (path: string) {
			const { root } = page;
			const { container, history, unmount } = yield* Effect.provide(mountedApp(app, path, root && { root }), work.services);
			page.close = unmount;
			page.container = container;
			page.href = () => history.location.href;
			page.go = history.go;
		}),
		page,
		pending: work.busyOr(() => page.registry === undefined || page.registry.get(session.atom).waiting),
		work,
	};
});

export type Uses = Effect.Success<typeof openUses>;
