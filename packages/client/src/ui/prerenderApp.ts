import { Cause, Data, Effect, Predicate } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Router } from "effect/ui";
import { HtmlServer } from "effect/ui/html";
import { atBuild } from "#atBuild.ts";
import { plain } from "#markup.ts";
import { stateMarkup } from "#sentState.ts";
import { drawnPicture, type SharePicture } from "#ui/drawnPicture.ts";
import { previewTags } from "#ui/linkPreview.ts";
import { placeOf } from "#ui/Place.ts";
import type { BuiltApp, SessionApp } from "#ui/sessionApp.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { wholePage } from "#ui/wholePage.ts";

export class PrerenderFailure extends Data.TaggedError("PrerenderFailure")<{ readonly message: string }> {}

type Kind = "marketing" | "signedOut";

export interface PrerenderOptions {
	readonly picture?: SharePicture;
}

function kindOf({ audience, prerendered, queries, visitors }: AnyPages[string]): Kind | undefined {
	if (visitors !== undefined) {
		return kindOf(visitors);
	}
	if (prerendered === true) {
		return "marketing";
	}
	return audience === "signedOut" && queries === undefined ? "signedOut" : undefined;
}

const withCode = Effect.fnUntraced(function* (page: AnyPages[string]) {
	yield* Effect.orDie(Effect.forEach([page.load, page.visitors?.load], (load) => load ?? Effect.void, { concurrency: "unbounded", discard: true }));
	return { ...page, ...wholePage(page), visitors: wholePage(page.visitors) };
});

function hasParameter(path: string): boolean {
	return /[:*]/u.test(path);
}

function wordsOf(head: string) {
	const title = /<title\b[^>]*>(?<text>[^<]*)</u.exec(head)?.groups?.text;
	const description = /<meta\b(?=[^>]*\bname="description")[^>]*\bcontent="(?<text>[^"]*)"/u.exec(head)?.groups?.text;
	return { description: description === undefined ? undefined : plain(description), title: title === undefined ? undefined : plain(title) };
}

function messageOf(cause: Cause.Cause<unknown>): string {
	const error = Cause.squash(cause);
	return Predicate.isError(error) ? error.message : String(error);
}

const prerenderPage = Effect.fn("Client.prerenderPage")(function* ({ App, routes, services }: BuiltApp, path: string, kind: Kind) {
	const sets = Effect.map(AtomRegistry.AtomRegistry, (registry) => registry.set(atBuild, true));
	const place = Effect.map(Router.Router, (router) => placeOf(router.location()));
	const { failures, head, html, state } = yield* Effect.andThen(sets, HtmlServer.renderToHtml(App, place)).pipe(
		Effect.provide(services),
		Effect.provide(Router.static({ routes, url: path })),
	);
	const [failure] = failures;
	if (failure !== undefined) {
		return yield* new PrerenderFailure({ message: `the page ${path} failed to render: ${messageOf(failure.cause)}` });
	}
	return { body: `${html}${stateMarkup(HtmlServer.serializeState(state))}`, head, kind, path, share: wordsOf(head) };
});

// Which file's code an address needs, by the name of its page, so that the browser fetches it together with the app and not after it.
function namesOf(pages: AnyPages, routes: BuiltApp["routes"]) {
	return Object.entries(pages).flatMap(([tag, { load, tag: own = tag, visitors }]) => {
		const { path } = routes.routes[tag] ?? {};
		return path === undefined || path.endsWith("*") ? [] : [{ page: load && own, path, visitors: visitors?.load && visitors.tag }];
	});
}

// Writes every page that is `prerendered`, and those for visitors such as sign-up, as they look before the app knows who is there. Of a page that
// only says what a link to it shows, such as an invitation, it writes just that.
export const prerenderApp = Effect.fn("Client.prerenderApp")(function* ({ built }: SessionApp<Router.Services>, { picture }: PrerenderOptions = {}) {
	const app = yield* built;
	const loaded = yield* Effect.forEach(Object.entries(app.pages), ([tag, page]) => Effect.map(withCode(page), (whole) => [tag, whole] as const));
	const pages = loaded.flatMap(([tag, page]) => {
		const { path = "/*" } = app.routes.routes[tag] ?? {};
		const isShared = loaded.find(([other]) => app.routes.routes[other]?.path === path)?.[0] !== tag;
		const { linkPreview } = page.visitors ?? page;
		const kind = kindOf(page);
		const isWritten = kind === "marketing" || (kind === "signedOut" && !hasParameter(path));
		return isShared || !(isWritten || linkPreview) ? [] : [{ kind: isWritten ? kind : undefined, linkPreview, path }];
	});
	const parameter = pages.find(({ kind, path }) => kind !== undefined && hasParameter(path));
	if (parameter !== undefined) {
		return yield* new PrerenderFailure({
			message: `the page ${parameter.path} has a parameter in its address, and the build writes a page for one fixed address`,
		});
	}
	const draws = picture && drawnPicture(picture);
	const names = namesOf(app.pages, app.routes);
	const finished = yield* Effect.forEach(pages, ({ kind, linkPreview, path }) =>
		Effect.gen(function* () {
			const named = names.find((each) => each.path === path);
			const page =
				kind === undefined ? { body: undefined, head: "", kind: "invitation" as const, path, share: {} } : yield* prerenderPage(app, path, kind);
			return {
				...page,
				code: named?.visitors ?? named?.page,
				head: `${page.head}${linkPreview === undefined ? "" : previewTags(linkPreview)}`,
				share: { ...page.share, ...linkPreview, draws },
			};
		}),
	);
	return [
		...finished,
		...names.flatMap(({ page: code, path }) =>
			code === undefined ? [] : [{ body: undefined, code, head: "", kind: "app" as const, path, share: undefined }],
		),
	];
});
