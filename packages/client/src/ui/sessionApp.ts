import { Effect, Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type Route, Router, type View } from "effect/ui";
import { BrowserHost, HtmlHydrate } from "effect/ui/html";
import { sentState } from "#sentState.ts";
import type { AppClient } from "#ui/connect.ts";
import { placeOf } from "#ui/Place.ts";
import type { PagesOf, SessionAppNeeds, SessionAppOptions } from "#ui/SessionAppOptions.ts";
import { type AnyOptions, type Routes, shownApp } from "#ui/shownApp.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { PageRegistry, type VisitorAuth } from "#ui/visitor.ts";

const unanswered: VisitorAuth["session"] = { atom: Atom.make(AsyncResult.initial<null, unknown>(true)), end: Effect.never, refresh: Effect.never };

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

export function sessionApp<
	TUnion extends { readonly Type: { readonly _tag: string } } & Route.AnyUnion,
	const TPages extends PagesOf<TUnion>,
	TShell extends View.Content<never, unknown> = View.Content<never>,
>(routes: TUnion, options: SessionAppOptions<TPages & PagesOf<TUnion>, TShell, TUnion["Type"]>): SessionApp<SessionAppNeeds<TPages, TShell>>;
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
						// The page shows an outline until the app is there, and Effect UI adds to what it finds.
						container.replaceChildren();
					}
					const mounted = sent === undefined ? BrowserHost.mount(App, place, container) : HtmlHydrate.hydrate(App, place, container, sent);
					return Layer.provide(Layer.merge(opened, mounted), services);
				}),
			),
		routes,
	};
}
