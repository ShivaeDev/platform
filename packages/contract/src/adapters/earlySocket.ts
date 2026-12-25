import { pageRpcUrl } from "#adapters/pageRpcUrl.ts";

// The page's head script and the app are two bundles, so the socket passes between them on the page itself. Null says that the app has asked.
const EarlySocket = Symbol.for("@shivaedev/contract/EarlySocket");
const page: typeof globalThis & { [EarlySocket]?: WebSocket | null } = globalThis;

export function openEarlySocket(): void {
	if (page[EarlySocket] === undefined) {
		page[EarlySocket] = new WebSocket(pageRpcUrl().replace(/^http/u, "ws"));
	}
}

export function takeEarlySocket(url: string): WebSocket | undefined {
	const early = page[EarlySocket];
	page[EarlySocket] = null;
	return early?.url === url && early.readyState <= WebSocket.OPEN ? early : undefined;
}
