import type { IncomingMessage, ServerResponse } from "node:http";
import * as HttpStatus from "effect/http/HttpStatus";
import { fakeHttpAnswer } from "#server/adapters/fakeHttpAnswer.ts";
import { fakeHttpRespond } from "#server/adapters/fakeHttpSend.ts";
import type { fakeHttpControls } from "#server/fakeHttpControls.ts";
import type { FakeHttpRequestRecord, FakeHttpRoute, FakeHttpServiceOptions } from "#server/fakeHttpService.ts";

function match(route: FakeHttpRoute, method: string, pathname: string) {
	if ((route.method ?? "GET").toUpperCase() !== method) {
		return;
	}
	const pattern = route.path.split("/");
	const segments = pathname.split("/");
	const rest = pattern.at(-1)?.startsWith(":") && pattern.at(-1)?.endsWith("*");
	if (rest ? segments.length < pattern.length : pattern.length !== segments.length) {
		return;
	}
	return pathParams(pattern, segments);
}

function pathParams(pattern: string[], segments: string[]) {
	const params: Record<string, string> = {};
	for (const [index, part] of pattern.entries()) {
		const segment = segments[index] ?? "";
		if (part.startsWith(":")) {
			if (part.endsWith("*")) {
				if (index !== pattern.length - 1 || !segment) {
					return;
				}
				params[part.slice(1, -1)] = segments.slice(index).join("/");
			} else {
				params[part.slice(1)] = segment;
			}
		} else if (part !== segment) {
			return;
		}
	}
	return params;
}

function decodeParams(params: Record<string, string>) {
	try {
		for (const [name, value] of Object.entries(params)) {
			params[name] = value.split("/").map(decodeURIComponent).join("/");
		}
		return true;
	} catch {
		return false;
	}
}

function requestStatus(response: ServerResponse) {
	if (response.writableFinished) {
		return response.statusCode;
	}
	return response.destroyed ? "unanswered" : "pending";
}

export async function fakeHttpReceive(
	incoming: IncomingMessage,
	response: ServerResponse,
	options: FakeHttpServiceOptions,
	requests: FakeHttpRequestRecord[],
	controls: ReturnType<typeof fakeHttpControls>,
	tell: (line: string) => void,
	record: (request: FakeHttpRequestRecord, response: ServerResponse) => void,
) {
	try {
		const path = incoming.url ?? "/";
		const url = new URL(path, "http://127.0.0.1");
		const method = incoming.method ?? "GET";
		const found = Object.entries(options.routes).flatMap(([name, route]) => {
			const params = match(route, method, url.pathname);
			return params ? [{ name, params, route }] : [];
		})[0];
		const chunks: Buffer[] = [];
		for await (const chunk of incoming) {
			chunks.push(Buffer.from(chunk));
		}
		const params = found?.params ?? {};
		const request: FakeHttpRequestRecord = {
			body: Buffer.concat(chunks),
			headers: incoming.headers,
			method,
			params,
			path,
			query: url.searchParams,
			get status() {
				return requestStatus(response);
			},
		};
		const decoded = decodeParams(params);
		requests.push(request);
		record(request, response);
		tell(`fake HTTP received ${method} ${path}`);
		if (!decoded) {
			tell(`fake HTTP rejected ${method} ${path} with 400`);
			await fakeHttpRespond(response, { status: HttpStatus.fromLiteral("BadRequest") });
			return;
		}
		if ((options.guard && !options.guard(request)) || (found?.route.guard && !found.route.guard(request))) {
			tell(`fake HTTP rejected ${method} ${path} with 401`);
			await fakeHttpRespond(response, { status: HttpStatus.fromLiteral("Unauthorized") });
			return;
		}
		if (!found) {
			tell(`fake HTTP answered ${method} ${path} with 404`);
			await fakeHttpRespond(response, { status: HttpStatus.fromLiteral("NotFound") });
			return;
		}
		await fakeHttpAnswer(found.name, found.route, request, response, controls, tell);
	} catch (error) {
		controls.failed(incoming.method ?? "GET", incoming.url ?? "/", error);
		response.destroy();
	}
}
