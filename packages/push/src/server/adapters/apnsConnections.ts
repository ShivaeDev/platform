import { type ClientHttp2Session, connect, constants } from "node:http2";
import { Effect } from "effect";

export interface ApnsExchange {
	readonly body: string;
	readonly status: number;
}

function close(session: ClientHttp2Session) {
	return Effect.callback<void>((resume) => {
		if (session.closed) {
			resume(Effect.void);
			return;
		}
		session.close(() => resume(Effect.void));
	});
}

// APNs asks providers to keep their connections open and send every notification over them, so each origin keeps one HTTP/2 session for
// the scope's lifetime and a new one replaces it only after it closed or failed.
export const apnsConnections = Effect.acquireRelease(
	Effect.sync(() => new Map<string, ClientHttp2Session>()),
	(sessions) => Effect.forEach([...sessions.values()], close, { concurrency: "unbounded", discard: true }),
).pipe(
	Effect.map((sessions) => {
		function sessionFor(origin: string) {
			const open = sessions.get(origin);
			if (open !== undefined && !open.closed && !open.destroyed) {
				return open;
			}
			const session = connect(origin);
			function forget() {
				if (sessions.get(origin) === session) {
					sessions.delete(origin);
				}
			}
			session.on("error", forget);
			session.on("goaway", forget);
			session.on("close", forget);
			sessions.set(origin, session);
			return session;
		}
		return {
			// A session that hangs or failed would take every later request with it, so the caller drops it.
			discard: (origin: string) =>
				Effect.sync(() => {
					const session = sessions.get(origin);
					sessions.delete(origin);
					session?.destroy();
				}),
			post: (origin: string, path: string, headers: Readonly<Record<string, string>>, body: string) =>
				Effect.callback<ApnsExchange, Error>((resume) => {
					const stream = sessionFor(origin).request({ ...headers, ":method": "POST", ":path": path });
					let status: number | undefined;
					let answer = "";
					let settled = false;
					function settle(outcome: Effect.Effect<ApnsExchange, Error>) {
						if (!settled) {
							settled = true;
							resume(outcome);
						}
					}
					function finish() {
						settle(
							status === undefined ? Effect.fail(new Error("APNs closed the stream before it answered")) : Effect.succeed({ body: answer, status }),
						);
					}
					stream.setEncoding("utf8");
					stream.on("response", (response) => {
						status = Number(response[":status"]);
					});
					stream.on("data", (chunk: string) => {
						answer += chunk;
					});
					stream.on("end", finish);
					stream.on("close", finish);
					stream.on("error", (cause) => settle(Effect.fail(cause)));
					stream.end(body);
					return Effect.sync(() => {
						settled = true;
						if (!stream.closed) {
							stream.close(constants.NGHTTP2_CANCEL);
						}
					});
				}),
		};
	}),
);
