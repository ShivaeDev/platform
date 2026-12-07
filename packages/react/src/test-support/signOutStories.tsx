import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { SignOutRegistryContext } from "#client/SignOutRegistryContext.ts";
import { SignOutControls } from "#test/SignOutControls.tsx";
import { screenKit } from "#test/screenKit.ts";

interface State {
	readonly destinations: string[];
	owner?: { readonly action: Atom.AtomResultFn<void, void>; readonly registry: AtomRegistry.AtomRegistry };
	readonly requests: string[];
	readonly response: PromiseWithResolvers<void>;
	view?: Rendered;
}
function view(state: State) {
	if (!state.view) {
		throw new Error("No sign-out screen");
	}
	return state.view;
}
export const signOuts = storyKit(
	screenKit(
		"sign-out screen",
		(): State => ({ destinations: [], requests: [], response: Promise.withResolvers<void>() }),
		(state, screen) => ({
			authOwnerStartsSignOut: () =>
				screen.act("the auth owner dispatches sign-out", () => {
					if (!state.owner) {
						throw new Error("No sign-out owner");
					}
					state.owner.registry.set(state.owner.action, undefined);
				}),
			clickSignOut: () => screen.driver(view(state).container).click({ name: "Sign out", role: "button" }),
			destinations: () => Effect.sync(() => [...state.destinations]),
			leave: () => screen.act("the sign-out component unmounts", () => view(state).render(null)),
			phase: () => Effect.sync(() => view(state).container.querySelector("output")?.textContent),
			requests: () => Effect.sync(() => [...state.requests]),
			signOutSucceeds: () => screen.act("the sign-out request succeeds", () => state.response.resolve()),
		}),
	),
);
export function signOutIsReady() {
	return signOuts.trait("screen", "a signed-in route shows Sign out, and the server holds sign-out requests", function* ({ screen, state }) {
		const registry = yield* Effect.acquireRelease(
			Effect.sync(() => AtomRegistry.make()),
			(owner) => Effect.sync(() => owner.dispose()),
		);
		const action = Atom.fn(() =>
			Effect.gen(function* () {
				state.requests.push("sign-out");
				yield* Effect.promise(() => state.response.promise);
			}),
		);

		state.owner = { action, registry };
		const root = createRootRoute({ component: Outlet });
		const account = createRoute({ component: () => <SignOutControls action={action} />, getParentRoute: () => root, path: "/account" });
		const home = createRoute({ component: () => <h1>Home</h1>, getParentRoute: () => root, path: "/" });
		const history = createMemoryHistory({ initialEntries: ["/account"] });
		yield* Effect.acquireRelease(
			Effect.sync(() =>
				history.subscribe(({ location }) => {
					if (location.pathname === "/") {
						state.destinations.push(location.pathname);
					}
				}),
			),
			(unsubscribe) => Effect.sync(unsubscribe),
		);
		const router = createRouter({ history, routeTree: root.addChildren([account, home]) });
		state.view = yield* screen.open();
		yield* screen.act("open the signed-in route", () =>
			view(state).render(
				<SignOutRegistryContext.Provider value={registry}>
					<RouterProvider router={router} />
				</SignOutRegistryContext.Provider>,
			),
		);
	});
}
