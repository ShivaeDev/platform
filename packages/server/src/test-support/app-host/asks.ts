import { type IncomingMessage, request } from "node:http";
import { Effect } from "effect";

export interface Asked {
	readonly body?: string;
	readonly chunked?: boolean;
	readonly headers?: Readonly<Record<string, string>>;
	readonly method?: string;
}

function answer(response: IncomingMessage, body: string) {
	const { headers, statusCode: status } = response;
	return {
		allowedHeaders: headers["access-control-allow-headers"],
		allowedMethods: headers["access-control-allow-methods"],
		allowedOrigin: headers["access-control-allow-origin"],
		body,
		cached: headers["cache-control"],
		contentType: headers["content-type"],
		credentials: headers["access-control-allow-credentials"],
		etag: headers.etag,
		exposed: headers["access-control-expose-headers"],
		frames: [headers["x-frame-options"], headers["content-security-policy"]].filter((header) => header !== undefined),
		location: headers.location,
		packedWith: headers["content-encoding"],
		referrer: headers["referrer-policy"],
		status,
		transport: headers["strict-transport-security"],
		typed: headers["x-content-type-options"],
		varies: headers.vary,
	};
}

// fetch can set neither Host nor an address that is not a path, so the request goes through node:http as a browser or a proxy would send it.
export function asks(url: string, path: string, { body = "", chunked = false, headers = {}, method = "GET" }: Asked = {}) {
	const { hostname, port } = new URL(url);
	const length = method === "GET" || method === "HEAD" ? {} : { "content-length": Buffer.byteLength(body) };
	return Effect.callback<ReturnType<typeof answer>>((resume) => {
		const outgoing = request(
			{ headers: { ...(chunked ? { "transfer-encoding": "chunked" } : length), ...headers }, hostname, method, path, port },
			(response) => {
				let received = "";
				response.setEncoding("utf8");
				response.on("data", (part: string) => {
					received += part;
				});
				response.on("end", () => resume(Effect.succeed(answer(response, received))));
			},
		);
		outgoing.on("error", (error) => resume(Effect.die(error)));
		if (body !== "") {
			outgoing.write(body);
		}
		outgoing.end();
		return Effect.sync(() => outgoing.destroy());
	});
}
