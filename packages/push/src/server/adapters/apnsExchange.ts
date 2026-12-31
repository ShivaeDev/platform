import { type ClientHttp2Session, constants } from "node:http2";
import { Effect } from "effect";

export interface ApnsExchange {
	readonly body: string;
	// The channel that Apple made, on the answer to a request for one.
	readonly channel?: string;
	readonly status: number;
}

export interface ApnsRequest {
	readonly body?: string;
	readonly headers: Readonly<Record<string, string>>;
	readonly method: "DELETE" | "POST";
	readonly path: string;
}

export function apnsExchange(session: ClientHttp2Session, { body, headers, method, path }: ApnsRequest) {
	return Effect.callback<ApnsExchange, Error>((resume) => {
		const stream = session.request({ ...headers, ":method": method, ":path": path });
		let status: number | undefined;
		let channel: string | undefined;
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
				status === undefined
					? Effect.fail(new Error("APNs closed the stream before it answered"))
					: Effect.succeed({ body: answer, status, ...(channel === undefined ? {} : { channel }) }),
			);
		}
		stream.setEncoding("utf8");
		stream.on("response", (response) => {
			status = Number(response[":status"]);
			channel = response["apns-channel-id"]?.toString();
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
	});
}
