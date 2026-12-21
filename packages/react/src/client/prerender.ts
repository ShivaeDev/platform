import { RegistryContext } from "@effect/atom-react";
import { type AnyRouteMatch, createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { Effect, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement, type ReactElement, Suspense } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { routerLoad } from "#client/adapters/routerLoad.ts";
import { staticMarkup } from "#client/adapters/staticMarkup.ts";
import { type ClientApp, clientApp } from "#client/app.ts";
import { crashMessage } from "#client/crashReports.ts";
import { marketingPages } from "#client/marketingPages.ts";
import type { ClientModule, RegisteredAuth } from "#client/module.ts";
import { offlineProtocol } from "#client/offlineProtocol.ts";
import { PrerenderFailure } from "#client/PrerenderFailure.ts";
import { SessionApp } from "#client/SessionApp.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import { signedOutRouter } from "#client/signedOutRouter.ts";
import { defectOf } from "#client/useQueryDefect.ts";

export interface PrerenderedPage {
	readonly body: string;
	readonly head: string;
	readonly path: string;
}

export interface PrerenderRouting extends SessionRouting {
	readonly auth: RegisteredAuth;
	readonly image?: string | undefined;
}

type Meta = NonNullable<NonNullable<AnyRouteMatch["meta"]>[number]>;

function headElement(meta: Meta, index: number): ReactElement | undefined {
	if ("title" in meta && typeof meta.title === "string") {
		return createElement("title", { key: index }, meta.title);
	}
	const attributes = Object.fromEntries(Object.entries(meta).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
	return Object.keys(attributes).length === 0 ? undefined : createElement("meta", { ...attributes, key: index });
}

function routerAt(app: ClientApp, routing: PrerenderRouting, history: RouterHistory) {
	return signedOutRouter(app, { ...routing, history }, AtomRegistry.make()).router;
}

function attributeOf(meta: Meta, name: string): unknown {
	return Object.entries(meta).find(([key]) => key === name)?.[1];
}

function contentNamed(metas: readonly Meta[], key: "name" | "property", value: string): unknown {
	const found = metas.findLast((meta) => attributeOf(meta, key) === value);
	return found === undefined ? undefined : attributeOf(found, "content");
}

function openGraph(metas: readonly Meta[], image: string | undefined): readonly Meta[] {
	const derived = [
		["og:title", metas.map((meta) => attributeOf(meta, "title")).findLast((title) => typeof title === "string")],
		["og:description", contentNamed(metas, "name", "description")],
		["og:image", image],
	] as const;
	return derived.flatMap(([property, content]) =>
		typeof content === "string" && contentNamed(metas, "property", property) === undefined ? [{ content, property }] : [],
	);
}

const prerenderHead = Effect.fn("React.prerenderHead")(function* (path: string, app: ClientApp, routing: PrerenderRouting) {
	const router = routerAt(app, routing, createMemoryHistory({ initialEntries: [path] }));
	yield* routerLoad(path, router);
	const metas = router.state.matches.flatMap((match) => match.meta ?? []).filter((meta) => meta !== undefined);
	const elements = [...metas, ...openGraph(metas, routing.image)].flatMap((meta, index) => headElement(meta, index) ?? []);
	return elements.length === 0 ? "" : renderToStaticMarkup(createElement("head", null, elements)).replace(/^<head>|<\/head>$/gu, "");
});

// A view shows a crashed query in place, so the render itself succeeds.
function crashedQuery(registry: AtomRegistry.AtomRegistry): Option.Option<string> {
	const values = [...registry.getNodes().values()].map((node) => Option.getOrUndefined(node.valueOption()));
	const crashes = values.flatMap((value) => (AsyncResult.isAsyncResult(value) ? Option.toArray(defectOf(value)) : []));
	return Option.map(Option.fromUndefinedOr(crashes[0]), crashMessage);
}

const prerenderPage = Effect.fn("React.prerenderPage")(function* (
	path: string,
	app: ClientApp,
	routing: PrerenderRouting,
	requests: { count: number },
) {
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
				recheck: () => undefined,
				session: undefined,
			}),
		),
	);
	const before = requests.count;
	const { body, crash } = yield* staticMarkup(path, rendered).pipe(
		Effect.map((markup) => ({ body: markup, crash: crashedQuery(registry) })),
		Effect.ensuring(Effect.sync(() => registry.dispose())),
	);
	if (requests.count > before) {
		return yield* new PrerenderFailure({
			message: `the marketing page ${path} reads the server; a marketing page renders at build time, where no server answers`,
		});
	}
	if (Option.isSome(crash)) {
		return yield* new PrerenderFailure({ message: `the marketing page ${path} shows a query that crashed: ${crash.value}` });
	}
	return { body, head: yield* prerenderHead(path, app, routing), path } satisfies PrerenderedPage;
});

// Renders every route marked `staticData: { marketing: true }` the way SessionApp renders it while the session check runs, with no session and a client that makes no requests.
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
		try: () => routerAt(app, routing, createMemoryHistory({ initialEntries: ["/"] })),
	});
	const { image } = routing;
	if (image !== undefined && !/^(?:\/(?!\/)|https?:\/\/)/u.test(image)) {
		return yield* new PrerenderFailure({
			message: `the preview image ${image} is neither a path from the site's root, such as /social.png, nor an http or https address`,
		});
	}
	const { paths, refusals } = marketingPages(router);
	if (refusals.length > 0) {
		return yield* new PrerenderFailure({ message: refusals.join("\n") });
	}
	return yield* Effect.forEach(paths, (path) => prerenderPage(path, app, routing, requests));
});
