import { createServer, type Http2Session, type IncomingHttpHeaders } from "node:http2";
import { Effect, Queue } from "effect";

export interface ApnsRequest {
	readonly body: unknown;
	readonly headers: Readonly<Record<string, string>>;
	readonly path: string;
	readonly sealed: string | undefined;
}

interface ApnsAnswer {
	readonly reason?: string;
	readonly status: number;
}

function plainHeaders(headers: IncomingHttpHeaders) {
	return Object.fromEntries(
		Object.entries(headers).flatMap(([name, value]) => (name.startsWith(":") || typeof value !== "string" ? [] : [[name, value]])),
	);
}

// APNs over cleartext HTTP/2 on a loopback port: it records each notification and answers the way the story scripts it.
export const fakeApns = Effect.fnUntraced(function* () {
	const requests: ApnsRequest[] = [];
	const scripted: ApnsAnswer[] = [];
	const arrivals = yield* Queue.unbounded<ApnsRequest>();
	const sessions = new Set<Http2Session>();
	const server = createServer();
	server.on("session", (session) => {
		sessions.add(session);
		session.on("close", () => sessions.delete(session));
	});
	server.on("stream", (stream, headers) => {
		let body = "";
		stream.setEncoding("utf8");
		stream.on("data", (chunk: string) => {
			body += chunk;
		});
		stream.on("end", () => {
			const parsed: unknown = JSON.parse(body);
			const sealed = typeof parsed === "object" && parsed !== null && "s" in parsed && typeof parsed.s === "string" ? parsed.s : undefined;
			const request: ApnsRequest = { body: parsed, headers: plainHeaders(headers), path: String(headers[":path"]), sealed };
			requests.push(request);
			const answer = scripted.shift() ?? { status: 200 };
			stream.respond({ ":status": answer.status, "content-type": "application/json" });
			stream.end(answer.reason === undefined ? "" : JSON.stringify({ reason: answer.reason }));
			Queue.offerUnsafe(arrivals, request);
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
				for (const session of sessions) {
					session.destroy();
				}
				server.close(() => resume(Effect.void));
			}),
	);
	return {
		answerNext: (status: number, reason?: string) =>
			Effect.sync(() => {
				scripted.push(reason === undefined ? { status } : { reason, status });
			}),
		arrivals,
		requests: () => Effect.sync(() => [...requests]),
		url: `http://127.0.0.1:${port}`,
	};
});
