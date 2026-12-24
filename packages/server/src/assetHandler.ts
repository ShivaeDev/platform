import { Effect } from "effect";
import { HttpPlatform, HttpServerError, HttpServerRequest, HttpServerRespondable, HttpServerResponse, HttpStaticServer } from "effect/http";
import type { AssetOptions } from "#AssetOptions.ts";
import { assetHeaders, pageHeaders } from "#assetHeaders.ts";
import { PICTURES, PRERENDERED, prerenderedPages, servesMarketingHome } from "#prerenderedPages.ts";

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
		const pathname = new URL(request.url, "http://localhost").pathname;
		if (pathname.startsWith(PRERENDERED) && !pathname.startsWith(PICTURES)) {
			return HttpServerResponse.empty({ status: 404 });
		}
		const page = pages.find(({ addresses }) => addresses.test(pathname));
		if (page === undefined || (pathname === "/" && !(yield* servesMarketingHome()))) {
			const response = yield* staticFile;
			return pathname === "/" && page !== undefined ? HttpServerResponse.setHeader(response, "vary", "Cookie") : response;
		}
		return HttpServerResponse.setHeaders(page.response, pageHeaders(pathname));
	}).pipe(Effect.catch(HttpServerRespondable.toResponse));
});
