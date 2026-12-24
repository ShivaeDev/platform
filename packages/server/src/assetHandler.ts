import { Effect } from "effect";
import { HttpPlatform, HttpServerError, HttpServerRequest, HttpServerRespondable, HttpServerResponse, HttpStaticServer } from "effect/http";
import type { AssetOptions } from "#AssetOptions.ts";
import { askedByVisitor } from "#askedByVisitor.ts";
import { assetHeaders, pageHeaders } from "#assetHeaders.ts";
import { builtFor, PICTURES, PRERENDERED, prerenderedPages } from "#prerenderedPages.ts";

export const assetHandler = Effect.fnUntraced(function* (options: AssetOptions) {
	const platform = yield* HttpPlatform.HttpPlatform;
	const pages = yield* prerenderedPages(options.root);
	const staticFile = Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		let file: string | undefined;
		const response = yield* HttpStaticServer.make({ root: options.root, spa: true }).pipe(
			Effect.mapError((cause) => new HttpServerError.HttpServerError({ reason: new HttpServerError.InternalError({ cause, request }) })),
			Effect.flatten,
			Effect.provideService(HttpPlatform.HttpPlatform, {
				...platform,
				fileResponse: (name, settings) => {
					file = name;
					return platform.fileResponse(name, settings);
				},
			}),
		);
		if (file === undefined) {
			return response;
		}
		// Observe the selected file so SPA fallbacks and conditional responses share its policy.
		return HttpServerResponse.setHeaders(response, yield* assetHeaders(file));
	});
	return Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		const { pathname, searchParams } = new URL(request.url, "http://localhost");
		if (pathname.startsWith(PRERENDERED) && !pathname.startsWith(PICTURES)) {
			return HttpServerResponse.empty({ status: 404 });
		}
		const page = pages.find(({ addresses }) => addresses.test(pathname));
		if (page === undefined || !builtFor(page, searchParams)) {
			return yield* staticFile;
		}
		if (page.visitors && !(yield* askedByVisitor())) {
			return HttpServerResponse.setHeader(yield* staticFile, "vary", "Cookie");
		}
		return HttpServerResponse.setHeaders(page.response, pageHeaders(page.visitors));
	}).pipe(Effect.catch(HttpServerRespondable.toResponse));
});
