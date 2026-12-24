import type { Request } from "happy-dom";

export async function documentRequest(
	fetch: typeof globalThis.fetch,
	request: Request,
	body: Buffer<ArrayBuffer> | null,
	headers: Readonly<Record<string, string>>,
) {
	// The window drops every sec- header, so a navigation shows only in what it accepts.
	const sent = headers.accept?.startsWith("text/html") ? { ...headers, "sec-fetch-dest": "document" } : headers;
	const controller = new AbortController();
	function abort() {
		controller.abort(request.signal.reason);
	}
	function release() {
		request.signal.removeEventListener("abort", abort);
	}
	if (request.signal.aborted) {
		abort();
	}
	request.signal.addEventListener("abort", abort, { once: true });
	try {
		return {
			release,
			response: await fetch(request.url, { body, headers: sent, method: request.method, redirect: "manual", signal: controller.signal }),
		};
	} catch (error) {
		release();
		throw error;
	}
}
