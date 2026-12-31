import { Effect, Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type Route, Router, type View } from "effect/ui";
import { BrowserHost, HtmlHydrate } from "effect/ui/html";
import type { Auth } from "#Auth.ts";
import { sentState } from "#sentState.ts";
import type { AppClient } from "#ui/connect.ts";
import type { Checked, CheckedShell } from "#ui/needs.ts";
import { placeOf } from "#ui/Place.ts";
import type { Given, PagesOf, SessionAppNeeds, SessionAppOptions } from "#ui/SessionAppOptions.ts";
import { type AnyOptions, type Routes, shownApp } from "#ui/shownApp.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { PageRegistry, type VisitorAuth } from "#ui/visitor.ts";

const unanswered: Auth["session"] = { atom: Atom.make(AsyncResult.initial<null, never>(true)), end: Effect.never, refresh: Effect.never };

export interface BuiltApp extends ReturnType<typeof shownApp> {
	readonly pages: AnyPages;
	readonly routes: Routes;
}

// For a test that waits until the app is done: the registry of the page, and that of each person who signs in.
export interface Watch {
	readonly onConnect?: (registry: AtomRegistry.AtomRegistry) => void;
	readonly onOpen?: (registry: AtomRegistry.AtomRegistry) => void;
}

export interface SessionApp<out R> {
	readonly auth: VisitorAuth;
	readonly built: Effect.Effect<BuiltApp>;
	readonly client: AppClient;
	readonly mountIn: (container: Element, watch?: Watch) => Layer.Layer<never, never, R | Router.Services>;
	readonly routes: Route.AnyUnion;
}

type Routed<TPages, TRouted> = Readonly<Record<Exclude<keyof TPages, keyof TRouted>, "No route in Route.union has the name of this page">>;

type Shell<TShell, TChecked, TRoute> = (
	...drawn: Parameters<NonNullable<SessionAppOptions<unknown, View.Content<never, unknown>, TRoute>["shell"]>>
) => TChecked & TShell;

export function sessionApp<
	TUnion extends { readonly Type: { readonly _tag: string } } & Route.AnyUnion,
	const TPages extends PagesOf<TUnion>,
	TAuth extends VisitorAuth,
	TContracts,
	TShell extends View.Content<never, unknown> = View.Content<never>,
>(
	routes: TUnion,
	options: Omit<SessionAppOptions<unknown, TShell, TUnion["Type"]>, "auth" | "client" | "pages" | "shell"> & {
		readonly auth: TAuth;
		readonly client: AppClient<TContracts>;
		// The sentences come first, because the compiler prints the first part that does not fit.
		readonly pages: Checked<TPages, Given<TUnion, TAuth, TContracts>> & Routed<TPages, PagesOf<TUnion>> & (PagesOf<TUnion> & TPages);
		readonly shell?: Shell<TShell, CheckedShell<TShell, Given<TUnion, TAuth, TContracts>>, TUnion["Type"]>;
	},
): SessionApp<Exclude<SessionAppNeeds<TPages, TShell>, Given<TUnion, TAuth, TContracts>>>;
export function sessionApp(routes: Routes, options: AnyOptions): SessionApp<never> {
	const { auth, client, pages } = options;
	function shown(changed: Partial<AnyOptions>) {
		return routes.catchAll === undefined
			? Effect.die('The routes need one for "/*", which shows that there is no such page')
			: Effect.succeed(shownApp(routes, routes.catchAll, { ...options, ...changed }));
	}
	const place = Effect.map(Router.Router, (router) => placeOf(router.location()));
	return {
		auth,
		built: Effect.map(shown({ auth: { ...auth, session: unanswered } }), (app) => ({ ...app, pages, routes })),
		client,
		mountIn: (container, { onConnect = options.onConnect, onOpen } = {}) =>
			Layer.unwrap(
				Effect.map(shown(onConnect === undefined ? {} : { onConnect }), ({ App, services }) => {
					const opened = Layer.effectDiscard(Effect.map(PageRegistry, (page) => onOpen?.(page)));
					const sent = sentState(container);
					if (sent === undefined) {
						container.replaceChildren();
					}
					const mounted = sent === undefined ? BrowserHost.mount(App, place, container) : HtmlHydrate.hydrate(App, place, container, sent);
					return Layer.provide(Layer.merge(opened, mounted), services);
				}),
			),
		routes,
	};
}
