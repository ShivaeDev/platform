import type { ServerResponse } from "node:http";
import * as HttpStatus from "effect/http/HttpStatus";
import type { FakeHttpReply } from "#server/fakeHttpService.ts";

function closed(response: ServerResponse) {
	return new Promise<undefined>((resolve) => {
		response.once("close", () => resolve(undefined));
	});
}

export async function fakeHttpPause(response: ServerResponse, pending: Promise<void>) {
	await Promise.race([pending, closed(response)]);
}

async function sendChunks(response: ServerResponse, chunks: NonNullable<FakeHttpReply["chunks"]>) {
	const hungUp = closed(response);
	const iterator = Symbol.asyncIterator in chunks ? chunks[Symbol.asyncIterator]() : chunks[Symbol.iterator]();
	try {
		while (!response.destroyed) {
			const next = await Promise.race([iterator.next(), hungUp]);
			if (!next || next.done) {
				break;
			}
			await new Promise<void>((resolve, reject) => {
				response.write(next.value, (error) => (error ? reject(error) : resolve()));
			});
		}
	} finally {
		void Promise.resolve(iterator.return?.()).catch(() => response.destroy());
	}
}

function replyBody(body: unknown) {
	if (body instanceof Uint8Array || body === undefined) {
		return body;
	}
	return JSON.stringify(body);
}

export async function fakeHttpRespond(response: ServerResponse, reply: FakeHttpReply, stall?: { readonly enter: () => Promise<void> }) {
	const body = replyBody(reply.body);
	const framing = reply.body === undefined && reply.chunks === undefined ? {} : { "content-type": "application/json" };
	response.writeHead(reply.status ?? HttpStatus.fromLiteral("OK"), { ...framing, ...reply.headers });
	if (stall) {
		response.flushHeaders();
		await fakeHttpPause(response, stall.enter());
	}
	if (reply.chunks) {
		await sendChunks(response, reply.chunks);
	}
	if (!response.destroyed) {
		response.end(body);
	}
}

export async function fakeHttpStrike(response: ServerResponse, kind: "drop" | "reset") {
	if (kind === "reset") {
		response.writeHead(HttpStatus.fromLiteral("OK"), { "content-type": "application/json" });
		response.flushHeaders();
		await new Promise<void>((resolve) => {
			response.write("", () => resolve());
		});
	}
	response.destroy();
}
