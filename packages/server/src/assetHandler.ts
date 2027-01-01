import { Effect, Path } from "effect";
import {
	Headers,
	HttpBody,
	HttpMiddleware,
	HttpPlatform,
	HttpServerError,
	HttpServerRequest,
	HttpServerRespondable,
	HttpServerResponse,
	HttpStaticServer,
} from "effect/http";
import type { AssetOptions } from "#AssetOptions.ts";
import { askedByVisitor } from "#askedByVisitor.ts";
import { assetHeaders, pageHeaders } from "#assetHeaders.ts";
import { packedFiles } from "#packedFiles.ts";
import { builtFor, PICTURES, PRERENDERED, prerenderedPages } from "#prerenderedPages.ts";
import { startedPage } from "#startedPage.ts";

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
	const written = pages.filter(({ kind }) => kind !== "app");
	const apps = pages
		.filter(({ kind }) => kind === "app")
		.map(({ addresses, response, text, type }) => ({
			addresses,
			response,
			started: HttpServerResponse.setBody(response, HttpBody.text(startedPage(text), type)),
		}));
	const staticFile = Effect.fnUntraced(function* (visiting: ReturnType<typeof askedByVisitor>, pathname: string) {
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
		if (file.endsWith(".map")) {
			return HttpServerResponse.empty({ status: 404 });
		}
		// Observe the selected file so SPA fallbacks and conditional responses share its policy.
		const headers = yield* assetHeaders(file);
		const app = apps.find(({ addresses }) => addresses.test(pathname));
		if (file !== index || app === undefined) {
			return HttpServerResponse.setHeaders(response, headers);
		}
		return HttpServerResponse.setHeaders((yield* visiting) ? app.response : app.started, headers);
	});
	return Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest;
		const { pathname, searchParams } = new URL(request.url, "http://localhost");
		if (pathname.startsWith(PRERENDERED) && !pathname.startsWith(PICTURES)) {
			return HttpServerResponse.empty({ status: 404 });
		}
		const visiting = yield* Effect.cached(askedByVisitor());
		const page = written.find(({ addresses }) => addresses.test(pathname));
		if (page === undefined || !builtFor(page, searchParams)) {
			return yield* staticFile(visiting, pathname);
		}
		if (page.visitors && !(yield* visiting)) {
			return HttpServerResponse.setHeader(yield* staticFile(visiting, pathname), "vary", "Cookie");
		}
		return HttpServerResponse.setHeaders(page.response, pageHeaders(page.visitors));
	}).pipe(Effect.catch(HttpServerRespondable.toResponse), HttpMiddleware.compression());
});
