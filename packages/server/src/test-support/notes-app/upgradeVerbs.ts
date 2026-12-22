import * as NodeWs from "@effect/platform-node/NodeWS";
import { Effect } from "effect";
import type { HostState } from "#test/app-host/state.ts";

export function upgradeVerbs(host: HostState, tell: (line: string) => void) {
	return {
		opensSocket: (device: string, headers: Readonly<Record<string, string>>) => {
			tell(`${device}'s browser opens a socket with ${JSON.stringify(headers)}`);
			return Effect.callback<string>((resume) => {
				const socket = new NodeWs.WebSocket(`${host.url.replace(/^http/u, "ws")}/rpc`, {
					headers: { cookie: `session=${encodeURIComponent(device)}`, ...headers },
				});
				socket.once("open", () => {
					socket.close();
					resume(Effect.succeed("opened"));
				});
				socket.once("unexpected-response", (_request, response) => {
					response.resume();
					resume(Effect.succeed(`refused with ${response.statusCode}`));
					socket.terminate();
				});
				socket.on("error", (error) => resume(Effect.die(error)));
			});
		},
	};
}
