import { request } from "node:http";
import type { HostState } from "#test/app-host/state.ts";
import { io } from "#test/app-host/state.ts";

export interface AskedAt {
	readonly accept?: string;
	readonly forwardedHost?: string;
	readonly host: string;
	readonly method?: string;
}

// fetch cannot set Host or send an address that is not a path, so the request goes through node:http as a browser or proxy would send it.
function ask(url: string, address: string, { accept, forwardedHost, host, method = "GET" }: AskedAt) {
	const { hostname, port } = new URL(url);
	const headers = {
		host,
		...(accept === undefined ? {} : { accept }),
		...(forwardedHost === undefined ? {} : { "x-forwarded-host": forwardedHost, "x-forwarded-proto": "https" }),
	};
	return new Promise<{ readonly body: string; readonly location: string | undefined; readonly status: number | undefined }>((resolve, reject) => {
		const outgoing = request({ headers, hostname, method, path: address, port }, (response) => {
			let body = "";
			response.setEncoding("utf8");
			response.on("data", (chunk: string) => {
				body += chunk;
			});
			response.on("end", () => resolve({ body, location: response.headers.location, status: response.statusCode }));
		});
		outgoing.on("error", reject);
		outgoing.end();
	});
}

export function aliasVerbs(state: HostState, tell: (line: string) => void) {
	return {
		askAt: (address: string, at: AskedAt) => {
			const through = at.forwardedHost === undefined ? "" : ` through a proxy forwarding ${at.forwardedHost}`;
			tell(`a client sends ${at.method ?? "GET"} ${address} to ${at.host}${through}`);
			return io(() => ask(state.url, address, at));
		},
	};
}
