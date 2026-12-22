import { Effect } from "effect";
import { bytesInWords } from "#test/bytesInWords.ts";

export interface Send {
	readonly body?: string;
	readonly headers?: Readonly<Record<string, string>>;
	readonly method?: string;
}

interface Call {
	readonly answer: Promise<string>;
	readonly connection: AbortController;
	readonly status: Promise<string>;
}

async function exchange(url: string, init: RequestInit, responded: (status: string) => void) {
	let status: string | undefined;
	try {
		const response = await fetch(url, init);
		status = `HTTP ${response.status}`;
		responded(status);
		const body = bytesInWords(Buffer.from(await response.arrayBuffer()));
		return body === "" ? status : `${status} ${body}`;
	} catch {
		return status === undefined ? "connection lost" : `${status}, then connection lost`;
	}
}

export function httpClient(baseUrl: string, credentials: Readonly<Record<string, string>>, tell: (line: string) => void) {
	const calls = new Map<string, Call>();
	function open(path: string, send: Send): Call {
		const connection = new AbortController();
		const status = Promise.withResolvers<string>();
		const init = { headers: credentials, ...send, signal: connection.signal };
		return { answer: exchange(`${baseUrl}${path}`, init, status.resolve), connection, status: status.promise };
	}
	function named(name: string) {
		const call = calls.get(name);
		return call === undefined ? Effect.die(`No request named "${name}" was sent.`) : Effect.succeed(call);
	}
	return {
		answer: (name: string) => Effect.flatMap(named(name), ({ answer }) => Effect.promise(() => answer)),
		asks: (path: string, send: Send = {}) => {
			tell(`the client asks for ${send.method ?? "GET"} ${path}`);
			return Effect.promise(() => open(path, send).answer);
		},
		contentType: (path: string, send: Send = {}) =>
			Effect.promise(async () => {
				const response = await fetch(`${baseUrl}${path}`, { headers: credentials, ...send });
				await response.arrayBuffer();
				return response.headers.get("content-type");
			}),
		hangsUp: (name: string) => {
			tell(`${name} hangs up`);
			return Effect.map(named(name), ({ connection }) => connection.abort());
		},
		sends: (name: string, path: string, send: Send = {}) =>
			Effect.sync(() => {
				tell(`${name} sends ${send.method ?? "GET"} ${path}`);
				calls.set(name, open(path, send));
			}),
		status: (name: string) => Effect.flatMap(named(name), ({ status }) => Effect.promise(() => status)),
	};
}
