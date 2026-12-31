import { constants, createServer, type Http2Session, type IncomingHttpHeaders, type ServerHttp2Stream } from "node:http2";
import { Effect, Option, Queue, Schema } from "effect";

export interface ApnsRequest {
	readonly body: unknown;
	readonly bytes: number;
	readonly connection: number;
	readonly headers: Readonly<Record<string, string>>;
	readonly method: string;
	readonly path: string;
	readonly sealed: string | undefined;
	readonly token: string;
}

export type ApnsAnswer =
	{ readonly kind: "answer"; readonly reason?: string; readonly status: number } | { readonly kind: "close" } | { readonly kind: "hold" };

// What Apple answers when all is well, by what is asked: a channel is made with 201 and closed with 204.
const USUAL: Readonly<Record<string, number>> = { "DELETE": 204, opens: 201 };

function plainHeaders(headers: IncomingHttpHeaders) {
	return Object.fromEntries(
		Object.entries(headers).flatMap(([name, value]) => (name.startsWith(":") || typeof value !== "string" ? [] : [[name, value]])),
	);
}

const Notification = Schema.Struct({ s: Schema.String });
const StandingStart = Schema.Struct({ aps: Schema.Struct({ attributes: Notification }) });
const readSealed = Schema.decodeUnknownOption(Schema.Union([Notification, StandingStart]));

function sealedOf(body: unknown) {
	return Option.getOrUndefined(Option.map(readSealed(body), (read) => ("s" in read ? read.s : read.aps.attributes.s)));
}

function requestOf(connection: number, headers: IncomingHttpHeaders, body: string): ApnsRequest {
	const parsed: unknown = body === "" ? undefined : JSON.parse(body);
	const path = String(headers[":path"]);
	return {
		body: parsed,
		bytes: Buffer.byteLength(body),
		connection,
		headers: plainHeaders(headers),
		method: String(headers[":method"]),
		path,
		sealed: sealedOf(parsed),
		token: path.replace("/3/device/", ""),
	};
}

function usualAnswer({ method, path }: ApnsRequest): ApnsAnswer {
	return { kind: "answer", status: USUAL[method === "POST" && path.endsWith("/channels") ? "opens" : method] ?? 200 };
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
	let channels = 0;
	function respond(stream: ServerHttp2Stream, status: number, reason: string | undefined) {
		channels += status === USUAL.opens ? 1 : 0;
		const channel = status === USUAL.opens ? { "apns-channel-id": `channel-${channels}` } : {};
		stream.respond({ ":status": status, "content-type": "application/json", ...channel });
		if (status !== USUAL.DELETE) {
			stream.end(reason === undefined ? "" : JSON.stringify({ reason }));
		}
	}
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
			const request = requestOf(connection, headers, body);
			requests.push(request);
			const answer = scripted.get(request.token)?.shift() ?? usualAnswer(request);
			if (answer.kind === "close") {
				stream.close(constants.NGHTTP2_NO_ERROR);
			} else if (answer.kind === "hold") {
				Queue.offerUnsafe(held, request);
			} else {
				respond(stream, answer.status, answer.reason);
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
