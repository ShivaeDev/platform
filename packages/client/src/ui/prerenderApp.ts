import { Cause, Data, Effect, Predicate } from "effect";
import { Router } from "effect/ui";
import { HtmlServer } from "effect/ui/html";
import { stateMarkup } from "#sentState.ts";
import { placeOf } from "#ui/Place.ts";
import type { BuiltApp, SessionApp } from "#ui/sessionApp.ts";
import type { AnyPages } from "#ui/shownPage.ts";

export class PrerenderFailure extends Data.TaggedError("PrerenderFailure")<{ readonly message: string }> {}

type Kind = "marketing" | "signedOut";

function kindOf({ audience, marketing, queries, visitors }: AnyPages[string]): Kind | undefined {
	if (visitors !== undefined) {
		return kindOf(visitors);
	}
	if (marketing === true) {
		return "marketing";
	}
	return audience === "signedOut" && queries === undefined ? "signedOut" : undefined;
}

function hasParameter(path: string): boolean {
	return /[:*]/u.test(path);
}

function plain(markup: string): string {
	return markup.replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
}

// What a chat shows for a link to the page.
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
	const place = Effect.map(Router.Router, (router) => placeOf(router.location()));
	const { failures, head, html, state } = yield* HtmlServer.renderToHtml(App, place).pipe(
		Effect.provide(services),
		Effect.provide(Router.static({ routes, url: path })),
	);
	const [failure] = failures;
	if (failure !== undefined) {
		return yield* new PrerenderFailure({ message: `the page ${path} failed to render: ${messageOf(failure.cause)}` });
	}
	return { body: `${html}${stateMarkup(HtmlServer.serializeState(state))}`, head, kind, path, share: wordsOf(head) };
});

// Writes every page made with `marketing`, and those for visitors such as sign-up, as they look before the app knows who is there.
export const prerenderApp = Effect.fn("Client.prerenderApp")(function* ({ built }: SessionApp<Router.Services>) {
	const app = yield* built;
	const pages = Object.entries(app.pages).flatMap(([tag, page]) => {
		const kind = kindOf(page);
		const { path = "/*" } = app.routes.routes[tag] ?? {};
		return kind === undefined || (kind === "signedOut" && hasParameter(path)) ? [] : [{ kind, path }];
	});
	const parameter = pages.find(({ path }) => hasParameter(path));
	if (parameter !== undefined) {
		return yield* new PrerenderFailure({
			message: `the page ${parameter.path} has a parameter in its address, and the build writes a page for one fixed address`,
		});
	}
	return yield* Effect.forEach(pages, ({ kind, path }) => prerenderPage(app, path, kind));
});
