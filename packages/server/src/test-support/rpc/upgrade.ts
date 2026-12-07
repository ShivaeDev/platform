import * as NodeWs from "@effect/platform-node/NodeWS";
import { Effect } from "effect";

export function upgrade(url: string, headers: Readonly<Record<string, string>>) {
	return Effect.map(upgradeAnswer(url, headers), ({ status }) => status);
}

export function upgradeAnswer(url: string, headers: Readonly<Record<string, string>>) {
	return Effect.promise(
		() =>
			new Promise<{ readonly contentType: string | undefined; readonly status: number | undefined }>((resolve, reject) => {
				const socket = new NodeWs.WebSocket(url.replace(/^http/u, "ws"), { headers });
				socket.once("error", reject);
				socket.once("open", () => {
					socket.close();
				});
				socket.once("upgrade", (response) => resolve({ contentType: response.headers["content-type"], status: response.statusCode }));
				socket.once("unexpected-response", (_request, response) => {
					response.resume();
					resolve({ contentType: response.headers["content-type"], status: response.statusCode });
					socket.terminate();
				});
			}),
	);
}
