import { constants, createServer, type Http2Session, type IncomingHttpHeaders } from "node:http2";
import { Effect, Queue } from "effect";

export interface ApnsRequest {
	readonly body: unknown;
	readonly bytes: number;
	readonly connection: number;
	readonly headers: Readonly<Record<string, string>>;
	readonly sealed: string | undefined;
	readonly token: string;
}

export type ApnsAnswer =
	{ readonly kind: "answer"; readonly reason?: string; readonly status: number } | { readonly kind: "close" } | { readonly kind: "hold" };

function plainHeaders(headers: IncomingHttpHeaders) {
	return Object.fromEntries(
		Object.entries(headers).flatMap(([name, value]) => (name.startsWith(":") || typeof value !== "string" ? [] : [[name, value]])),
	);
}

function sealedOf(body: unknown) {
	return typeof body === "object" && body !== null && "s" in body && typeof body.s === "string" ? body.s : undefined;
}

// APNs over cleartext HTTP/2 on a loopback port: it numbers its connections, records each notification and gives each device token the
// answers the story scripted for it, including closing the stream before any answer or never answering.
export const fakeApns = Effect.fnUntraced(function* () {
	const requests: ApnsRequest[] = [];
	const scripted = new Map<string, ApnsAnswer[]>();
	const held = yield* Queue.unbounded<ApnsRequest>();
	const sessions = new Map<Http2Session, number>();
	const server = createServer();
	let opened = 0;
	server.on("session", (session) => {
		opened += 1;
		sessions.set(session, opened);
		session.on("close", () => sessions.delete(session));
	});
	server.on("stream", (stream, headers) => {
		const connection = stream.session === undefined ? 0 : (sessions.get(stream.session) ?? 0);
		let body = "";
		stream.setEncoding("utf8");
		stream.on("data", (chunk: string) => {
			body += chunk;
		});
		stream.on("end", () => {
			const parsed: unknown = JSON.parse(body);
			const request: ApnsRequest = {
				body: parsed,
				bytes: Buffer.byteLength(body),
				connection,
				headers: plainHeaders(headers),
				sealed: sealedOf(parsed),
				token: String(headers[":path"]).replace("/3/device/", ""),
			};
			requests.push(request);
			const answer = scripted.get(request.token)?.shift() ?? { kind: "answer", status: 200 };
			if (answer.kind === "close") {
				stream.close(constants.NGHTTP2_NO_ERROR);
			} else if (answer.kind === "hold") {
				Queue.offerUnsafe(held, request);
			} else {
				stream.respond({ ":status": answer.status, "content-type": "application/json" });
				stream.end(answer.reason === undefined ? "" : JSON.stringify({ reason: answer.reason }));
			}
		});
	});
	const port = yield* Effect.acquireRelease(
		Effect.callback<number>((resume) => {
			server.listen(0, "127.0.0.1", () => {
				const address = server.address();
				resume(typeof address === "object" && address !== null ? Effect.succeed(address.port) : Effect.die("The fake APNs has no TCP port"));
			});
		}),
		() =>
			Effect.callback<void>((resume) => {
				for (const session of sessions.keys()) {
					session.destroy();
				}
				server.close(() => resume(Effect.void));
			}),
	);
	return {
		answers: (token: string, next: readonly ApnsAnswer[]) =>
			Effect.sync(() => {
				scripted.set(token, [...next]);
			}),
		nextHeld: Queue.take(held),
		requests: () => Effect.sync(() => [...requests]),
		url: `http://127.0.0.1:${port}`,
	};
});
