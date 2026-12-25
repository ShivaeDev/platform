import { Effect, Path } from "effect";
import { Headers, HttpPlatform, HttpServerError, HttpServerRequest, HttpServerRespondable, HttpServerResponse, HttpStaticServer } from "effect/http";
import type { AssetOptions } from "#AssetOptions.ts";
import { askedByVisitor } from "#askedByVisitor.ts";
import { assetHeaders, pageHeaders } from "#assetHeaders.ts";
import { packedFiles } from "#packedFiles.ts";
import { builtFor, PICTURES, PRERENDERED, prerenderedPages } from "#prerenderedPages.ts";

// A chat that draws the preview of a link accepts anything, and Effect gives the app's page only to a request that names HTML. A program that looks for one of these files or calls the API must still learn that it is not there.
const askingForPage = Effect.map(HttpServerRequest.HttpServerRequest, (request) => {
	const { accept = "*/*" } = request.headers;
	return accept.includes("*/*") && !/^\/(?:\.well-known|api)\//u.test(request.url)
		? request.modify({ headers: Headers.set(request.headers, "accept", "text/html") })
		: request;
});

export const assetHandler = Effect.fnUntraced(function* (options: AssetOptions) {
	const host = yield* HttpPlatform.HttpPlatform;
	const path = yield* Path.Path;
	const index = path.join(path.resolve(options.root), "index.html");
	const pages = yield* prerenderedPages(options.root);
	const app = pages.find(({ kind }) => kind === "app");
	const staticFile = Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		const platform = yield* Effect.provideService(packedFiles, HttpPlatform.HttpPlatform, host);
		let file: string | undefined;
		const response = yield* HttpStaticServer.make({ root: options.root, spa: true }).pipe(
			Effect.mapError((cause) => new HttpServerError.HttpServerError({ reason: new HttpServerError.InternalError({ cause, request }) })),
			Effect.flatten,
			Effect.provideServiceEffect(HttpServerRequest.HttpServerRequest, askingForPage),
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
		return HttpServerResponse.setHeaders(file === index && app !== undefined ? app.response : response, yield* assetHeaders(file));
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
