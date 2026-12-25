import { Effect, Option, Predicate } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { AppPage } from "#AppPage.ts";
import { assetHeaders } from "#assetHeaders.ts";
import { type PreviewWords, previewedPage } from "#previewedPage.ts";

// A link to something that is gone, and an address that nobody could have got from the app.
const isWrongAddress = Predicate.or(Predicate.isTagged("NotFound"), Predicate.isTagged("SchemaError"));

export function linkPreview<E, R>(path: HttpRouter.PathInput, words: Effect.Effect<PreviewWords, E, R>) {
	return HttpRouter.add(
		"GET",
		path,
		Effect.gen(function* () {
			const page = Option.flatten(yield* Effect.serviceOption(AppPage));
			if (Option.isNone(page)) {
				return HttpServerResponse.empty({ status: 404 });
			}
			// The page works without its preview, so a failed one never keeps anybody from the page.
			const preview = yield* words.pipe(
				Effect.asSome,
				Effect.catchIf(isWrongAddress, () => Effect.succeedNone),
				Effect.catchCause((cause) => Effect.as(Effect.logError("Link preview failed", cause), Option.none<PreviewWords>())),
			);
			const { origin } = yield* publicOrigin;
			const html = Option.match(preview, { onNone: () => page.value, onSome: (shown) => previewedPage(page.value, shown, origin) });
			return HttpServerResponse.text(html, { contentType: "text/html; charset=utf-8", headers: yield* assetHeaders("index.html") });
		}),
	);
}
