import { createServer, type IncomingMessage, request } from "node:http";
import { isIP } from "node:net";
import * as Effect from "effect/Effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { loopbackServer } from "#server/adapters/loopback.ts";
import { proxyConnections } from "#server/adapters/proxyConnections.ts";
import type { ForwardingProxyOptions } from "#server/forwardingProxy.ts";

// A visitor's edge presents the public host the visitor asked for as Host, as an edge that keeps the browser's Host does.
export function makeForwardingProxy(first: string, options: ForwardingProxyOptions, { presentsForwardedHost = false } = {}) {
	const connections = proxyConnections();
	let upstream = first;
	function requestOptions(incoming: IncomingMessage) {
		const forwardedHost = incoming.headers["x-forwarded-host"];
		return {
			family: options.localAddress === undefined ? undefined : isIP(options.localAddress),
			headers: {
				...incoming.headers,
				...(presentsForwardedHost && typeof forwardedHost === "string" ? { host: forwardedHost } : {}),
				"x-forwarded-for": [incoming.headers["x-forwarded-for"], ...(options.forwardedHops ?? [incoming.socket.remoteAddress])]
					.filter(Boolean)
					.join(", "),
				...options.headers,
			},
			localAddress: options.localAddress,
			method: incoming.method,
		};
	}
	const server = createServer((incoming, response) => {
		const outgoing = request(`${upstream}${incoming.url}`, requestOptions(incoming), (result) => {
			response.writeHead(result.statusCode ?? HttpStatus.fromLiteral("BadGateway"), result.headers);
			result.pipe(response);
		});
		outgoing.on("error", (error) => {
			if (response.headersSent) {
				response.destroy(error);
			} else {
				response.writeHead(HttpStatus.fromLiteral("BadGateway")).end();
			}
		});
		response.on("close", () => outgoing.destroy());
		incoming.pipe(outgoing);
	})
		.on("connection", connections.track)
		.on("upgrade", (incoming, downstream, head) => {
			const outgoing = request(`${upstream}${incoming.url}`, requestOptions(incoming));
			outgoing.on("upgrade", (result, upstreamSocket, upstreamHead) => {
				downstream.write(`HTTP/1.1 ${result.statusCode} ${result.statusMessage}\r\n`);
				for (let index = 0; index < result.rawHeaders.length; index += 2) {
					downstream.write(`${result.rawHeaders[index]}: ${result.rawHeaders[index + 1]}\r\n`);
				}
				downstream.write("\r\n");
				connections.upgrade(downstream, upstreamSocket, head, upstreamHead);
			});
			outgoing.on("response", (result) => {
				downstream.end(`HTTP/1.1 ${result.statusCode} ${result.statusMessage}\r\nConnection: close\r\n\r\n`);
				result.resume();
			});
			outgoing.on("error", () => downstream.destroy());
			downstream.on("error", () => outgoing.destroy());
			downstream.on("close", () => outgoing.destroy());
			outgoing.end();
		});
	return {
		...connections,
		forwardTo: (next: string) => {
			upstream = next;
		},
		server,
	};
}

function checkLocalAddress(host: string) {
	return Effect.scoped(loopbackServer(createServer(), { host }));
}

export const acquireProxy = Effect.fnUntraced(function* (
	upstream: string,
	options: ForwardingProxyOptions,
	edge: { readonly presentsForwardedHost?: boolean } = {},
) {
	if (options.localAddress !== undefined) {
		yield* checkLocalAddress(options.localAddress).pipe(
			Effect.mapError((cause) => new Error(`Cannot acquire forwarding proxy with local address ${options.localAddress}`, { cause })),
		);
	}
	const proxy = yield* Effect.sync(() => makeForwardingProxy(upstream, options, edge));
	const url = yield* loopbackServer(proxy.server);
	yield* Effect.addFinalizer(() => Effect.sync(proxy.close));
	return { disconnect: proxy.disconnect, forwardTo: proxy.forwardTo, hold: proxy.hold, online: proxy.online, url };
});
