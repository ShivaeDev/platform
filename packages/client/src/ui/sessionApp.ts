import { Effect, Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type Route, Router, type View } from "effect/ui";
import { BrowserHost, HtmlHydrate } from "effect/ui/html";
import type { Auth } from "#Auth.ts";
import { sendEarly } from "#earlySubmit.ts";
import { isFinished, sentState } from "#sentState.ts";
import type { AppPart, PartNeeds } from "#ui/AppPart.ts";
import { atAddresses, sameAddress } from "#ui/atAddresses.ts";
import type { AppClient } from "#ui/connect.ts";
import { linkedPages } from "#ui/linkedPages.ts";
import type { LacksAuth, LacksContract, Unless, WrongPages } from "#ui/needs.ts";
import { placeOf } from "#ui/Place.ts";
import type { PageServices } from "#ui/pages.ts";
import { type Routes, resolvable } from "#ui/resolvable.ts";
import type { Given, PagesOf, SessionAppNeeds, SessionAppOptions, WithMissing } from "#ui/SessionAppOptions.ts";
import { type AnyOptions, shownApp } from "#ui/shownApp.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { PageRegistry, type VisitorAuth } from "#ui/visitor.ts";

const unanswered: Auth["session"] = { atom: Atom.make(AsyncResult.initial<null, never>(true)), end: Effect.never, refresh: Effect.never };

export interface BuiltApp extends ReturnType<typeof shownApp> {
	readonly pages: AnyPages;
	readonly routes: Routes;
}

export interface Watch {
	// For a second app in one document, or the ids of their fields would be the same.
	readonly key?: string | undefined;
	readonly onConnect?: (registry: AtomRegistry.AtomRegistry) => void;
	readonly onOpen?: (registry: AtomRegistry.AtomRegistry) => void;
}

export interface SessionApp<out R> {
	readonly auth: VisitorAuth;
	readonly built: Effect.Effect<BuiltApp>;
	readonly client: AppClient;
	readonly linked: Layer.Layer<never, never, Router.Router>;
	readonly mountIn: (container: Element, watch?: Watch) => Layer.Layer<never, never, R | Router.Services>;
	readonly routes: Route.AnyUnion;
}

type NeedsOfParts<TParts extends readonly unknown[]> = TParts[number] extends AppPart<infer R> ? R : never;
type Lacking<TPages, TShell, TParts extends readonly unknown[], TGiven> = Exclude<
	NeedsOfParts<TParts> | PageServices<TPages> | View.Requirements<TShell>,
	TGiven
>;

export function sessionApp<
	TUnion extends { readonly Type: { readonly _tag: string } } & Route.AnyUnion,
	const TPages extends Readonly<Record<string, unknown>>,
	TAuth extends VisitorAuth,
	TContracts,
	TShell extends View.Content<never, unknown> = View.Content<never>,
	const TParts extends readonly AppPart<PartNeeds>[] = readonly [],
	TGiven = Given<TUnion, TAuth, TContracts>,
>(
	routes: TUnion & WithMissing<TUnion>,
	options: Omit<SessionAppOptions<unknown, TShell>, "auth" | "client" | "pages" | "parts"> & {
		readonly auth: Unless<LacksAuth<Lacking<TPages, TShell, TParts, TGiven>>, TAuth>;
		readonly client: Unless<LacksContract<Lacking<TPages, TShell, TParts, TGiven>>, AppClient<TContracts>>;
		readonly pages: Unless<WrongPages<PagesOf<TUnion>, TPages, TGiven>, PagesOf<TUnion> & TPages>;
		readonly parts?: TParts;
	},
): SessionApp<Exclude<SessionAppNeeds<TPages, TShell>, TGiven>>;
export function sessionApp(given: Routes, options: AnyOptions): SessionApp<never> {
	const routes = resolvable(given);
	const { auth, client } = options;
	const pages = atAddresses(routes, options.pages);
	const twice = sameAddress(routes, options.pages);
	function shown(changed: Partial<AnyOptions>) {
		if (routes.catchAll === undefined || twice !== undefined) {
			return Effect.die(twice ?? 'The routes need one for "/*", which shows that there is no such page');
		}
		return Effect.succeed(shownApp(routes, routes.catchAll, { ...options, pages, ...changed }));
	}
	const place = Effect.map(Router.Router, (router) => placeOf(router.location()));
	function codeOf(page: AnyPages[string] | undefined) {
		return Effect.ignore(page?.load ?? Effect.void);
	}
	// The page that opens first is there before the app is, so what the server sent stays until it is taken over. Finished HTML is of the page
	// for visitors. The page for "/*" follows by itself, so it is there when an address leads nowhere.
	const firstIn = Effect.fnUntraced(function* (container: Element) {
		const router = yield* Router.Router;
		const opened = pages[router.location().route._tag];
		yield* codeOf(isFinished(container) ? (opened?.visitors ?? opened) : opened);
		yield* Effect.forkDetach(codeOf(pages[routes.catchAll ?? ""]));
	});
	function mounted(App: BuiltApp["App"], container: Element, sent: ReturnType<typeof sentState>, key: string | undefined) {
		if (sent === undefined) {
			container.replaceChildren();
			return BrowserHost.mount(App, place, container, { key });
		}
		const hydrated = HtmlHydrate.hydrateEffect(App, place, container, sent);
		return Layer.effectDiscard(Effect.flatMap(hydrated, ({ adopted }) => Effect.forkScoped(Effect.andThen(adopted, Effect.sync(sendEarly)))));
	}
	return {
		auth,
		built: Effect.map(shown({ auth: { ...auth, session: unanswered } }), (app) => ({ ...app, pages, routes })),
		client,
		linked: linkedPages(routes, pages),
		mountIn: (container, { key, onConnect = options.onConnect, onOpen } = {}) =>
			Layer.unwrap(
				Effect.gen(function* () {
					yield* firstIn(container);
					const sent = sentState(container);
					const { App, services } = yield* shown({ takesOver: sent !== undefined, ...(onConnect && { onConnect }) });
					const opened = Layer.effectDiscard(Effect.map(PageRegistry, (page) => onOpen?.(page)));
					return Layer.provide(Layer.merge(opened, mounted(App, container, sent, key)), services);
				}),
			),
		routes,
	};
}
