import { RegistryContext } from "@effect/atom-react";
import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type ComponentType, createElement, Suspense } from "react";
import { routerLoad } from "#client/adapters/routerLoad.ts";
import { staticMarkup } from "#client/adapters/staticMarkup.ts";
import { type ClientApp, clientApp } from "#client/app.ts";
import { builtPageRouter } from "#client/builtPageRouter.ts";
import { builtPages } from "#client/builtPages.ts";
import { crashedQuery } from "#client/crashedQuery.ts";
import type { ClientModule, RegisteredAuth } from "#client/module.ts";
import { offlineProtocol } from "#client/offlineProtocol.ts";
import { PrerenderFailure } from "#client/PrerenderFailure.ts";
import { type PrerenderedPage, pageHead } from "#client/pageHead.ts";
import { prerenderInvitation } from "#client/prerenderInvitation.ts";
import { SessionApp, type SessionAppProps } from "#client/SessionApp.ts";
import type { SharePictureProps } from "#client/SharedWords.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";

export interface PrerenderRouting extends SessionRouting {
	readonly auth: RegisteredAuth;
	readonly picture?: ComponentType<SharePictureProps> | undefined;
}

const UNANSWERED: SessionAppProps["session"] = { atom: Atom.make(AsyncResult.initial<null, unknown>(true)), refresh: Effect.never };

const prerenderHead = Effect.fn("React.prerenderHead")(function* (path: string, app: ClientApp, routing: PrerenderRouting) {
	const router = builtPageRouter(app, routing, AtomRegistry.make(), path);
	yield* routerLoad(path, router);
	return pageHead(
		router.stores.matches.get().flatMap((match) => match.meta ?? []),
		routing.picture,
	);
});

const prerenderBody = Effect.fn("React.prerenderBody")(function* (path: string, app: ClientApp, routing: PrerenderRouting) {
	const registry = AtomRegistry.make();
	// The build renders without a document, where the router leaves out the Suspense boundary its browser tree puts around the matches, and hydration matches boundaries by position.
	const rendered = createElement(
		Suspense,
		{ fallback: null },
		createElement(
			RegistryContext.Provider,
			{ value: registry },
			createElement(SessionApp, {
				...routing,
				app,
				history: createMemoryHistory({ initialEntries: [path] }),
				session: UNANSWERED,
			}),
		),
	);
	const { body, crash } = yield* staticMarkup(path, rendered).pipe(
		Effect.map((markup) => ({ body: markup, crash: crashedQuery(registry) })),
		Effect.ensuring(Effect.sync(() => registry.dispose())),
	);
	if (Option.isSome(crash)) {
		return yield* new PrerenderFailure({ message: `the page ${path} shows a query that crashed: ${crash.value}` });
	}
	return body;
});

const prerenderPage = Effect.fn("React.prerenderPage")(function* (
	path: string,
	kind: "marketing" | "signedOut",
	app: ClientApp,
	routing: PrerenderRouting,
) {
	const body = yield* prerenderBody(path, app, routing);
	return { body, ...(yield* prerenderHead(path, app, routing)), kind, path } satisfies PrerenderedPage;
});

// Renders every route marked `marketing: true` or `signedOut: true` the way SessionApp renders it while the session check runs, with no session and a client that makes no requests. An invitation renders the page that its guard sends a visitor to.
export const prerenderPages = Effect.fn("React.prerenderPages")(function* (modules: readonly ClientModule[], routing: PrerenderRouting) {
	const requests = { count: 0 };
	const app = clientApp(modules, {
		protocol: offlineProtocol(() => {
			requests.count += 1;
		}),
		url: "http://prerender.invalid/rpc",
	});
	const router = yield* Effect.try({
		catch: (cause) => new PrerenderFailure({ message: cause instanceof Error ? cause.message : String(cause) }),
		try: () => builtPageRouter(app, routing, AtomRegistry.make(), "/"),
	});
	const { invitations, marketing, refusals, signedOut } = builtPages(router);
	if (refusals.length > 0) {
		return yield* new PrerenderFailure({ message: refusals.join("\n") });
	}
	const website = yield* Effect.forEach(marketing, (path) =>
		Effect.gen(function* () {
			const before = requests.count;
			const page = yield* prerenderPage(path, "marketing", app, routing);
			if (requests.count > before) {
				return yield* new PrerenderFailure({
					message: `the marketing page ${path} reads the server; a marketing page renders at build time, where no server answers`,
				});
			}
			return page;
		}),
	);
	const doors = yield* Effect.forEach(signedOut, (path) => prerenderPage(path, "signedOut", app, routing));
	const invited = yield* Effect.forEach(invitations, ({ head, path, rendered }) =>
		Effect.gen(function* () {
			const words = yield* prerenderInvitation({ head, path }, routing.picture);
			return { ...words, ...(rendered ? { body: yield* prerenderBody(path, app, routing) } : {}), kind: "invitation" as const, path };
		}),
	);
	const pages: readonly PrerenderedPage[] = [...website, ...doors, ...invited];
	return pages;
});
