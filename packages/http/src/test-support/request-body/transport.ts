import { request } from "node:http";
import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";

export interface Post {
	readonly chunks: readonly Uint8Array[];
	readonly contentLength?: number;
}

function sendPost(url: string, { chunks, contentLength }: Post): Promise<Buffer | string> {
	const { promise, reject, resolve } = Promise.withResolvers<Buffer | string>();
	const headers = contentLength === undefined ? {} : { "content-length": contentLength };
	const outgoing = request(url, { agent: false, headers, method: "POST" }, (response) => {
		const received: Buffer[] = [];
		response.on("data", (chunk: Buffer) => received.push(chunk));
		response.on("end", () => {
			outgoing.destroy();
			const { statusCode } = response;
			resolve(statusCode === HttpStatus.fromLiteral("OK") ? Buffer.concat(received) : `HTTP ${statusCode}: ${detailOf(Buffer.concat(received))}`);
		});
	});
	outgoing.on("error", reject);
	for (const chunk of chunks) {
		outgoing.write(chunk);
	}
	if (contentLength === undefined) {
		outgoing.end();
	} else {
		outgoing.flushHeaders();
	}
	return promise;
}

function detailOf(body: Buffer) {
	return Reflect.get(new Object(JSON.parse(body.toString())), "detail");
}

export function posted(url: string, post: Post) {
	return Effect.promise(() => sendPost(url, post));
}
