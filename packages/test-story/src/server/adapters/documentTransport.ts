import * as HttpStatus from "effect/http/HttpStatus";
import type { IBrowserFrame, IFetchInterceptor } from "happy-dom";
import FetchRequestHeaderUtility from "happy-dom/lib/fetch/utilities/FetchRequestHeaderUtility.js";
import * as PropertySymbol from "happy-dom/lib/PropertySymbol.js";
import WindowBrowserContext from "happy-dom/lib/window/WindowBrowserContext.js";
import { documentRequest } from "#server/adapters/documentRequest.ts";
import { documentResponse, documentResponseHeaders } from "#server/adapters/documentResponse.ts";
import { documentRedirect } from "#server/documentRedirect.ts";

type DocumentRequest = Parameters<NonNullable<IFetchInterceptor["beforeAsyncRequest"]>>[0];

// happy-dom counts a request as document work just before it calls the interceptor and stops counting only when the interceptor answers, so a request
// that fails would keep the window busy for good. Task ids are consecutive: the id of a task started here names the request's own, one before it.
function requestWork(frame: IBrowserFrame) {
	const work = frame[PropertySymbol.asyncTaskManager];
	const following = work.startTask();
	work.endTask(following);
	return { end: () => work.endTask(following - 1) };
}

async function sendDocumentRequest(fetch: typeof globalThis.fetch, frame: IBrowserFrame, { request, window }: DocumentRequest) {
	let current = request;
	let body = current.body === null ? null : Buffer.from(await current.arrayBuffer());
	for (let redirects = 0; redirects <= 20; redirects += 1) {
		const { Connection: _connection, ...headers } = FetchRequestHeaderUtility.getRequestHeaders({
			browserFrame: frame,
			request: current,
			window,
		});
		const { release, response } = await documentRequest(fetch, current, body, headers);
		const responseHeaders = documentResponseHeaders(response, current, frame);
		const location = response.headers.get("location");
		if (
			!Array.of<number>(
				HttpStatus.fromLiteral("MovedPermanently"),
				HttpStatus.fromLiteral("Found"),
				HttpStatus.fromLiteral("SeeOther"),
				HttpStatus.fromLiteral("TemporaryRedirect"),
				HttpStatus.fromLiteral("PermanentRedirect"),
			).includes(response.status)
			|| location === null
			|| current.redirect === "manual"
		) {
			return documentResponse(response, current, frame, release, redirects > 0, responseHeaders);
		}
		await response.body?.cancel();
		release();
		if (current.redirect === "error" || redirects === 20) {
			throw new Error(`test-story cannot follow redirect from ${current.url}`);
		}
		const next = documentRedirect(current, window, new URL(location, current.url), response.status, body);
		current = next.request;
		body = next.body;
	}
	throw new Error(`test-story reached the redirect limit for ${request.url}`);
}

export function documentTransport(fetch: typeof globalThis.fetch): IFetchInterceptor {
	return {
		async beforeAsyncRequest(outgoing) {
			const frame = new WindowBrowserContext(outgoing.window).getBrowserFrame();
			if (!frame) {
				throw new Error("test-story cannot fetch after the document has closed");
			}
			const work = requestWork(frame);
			try {
				return await sendDocumentRequest(fetch, frame, outgoing);
			} catch (error) {
				work.end();
				throw error;
			}
		},
		beforeSyncRequest({ request }) {
			throw new Error(`test-story refuses synchronous document requests to ${new URL(request.url).hostname}; use fetch instead`);
		},
	};
}
