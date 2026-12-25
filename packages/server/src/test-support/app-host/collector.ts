import { createServer } from "node:net";
import { promisify } from "node:util";
import { type HostState, io } from "#test/app-host/state.ts";
import { host } from "#test/app-host/story.ts";
import { otlpReceiver } from "#test/otlpReceiver.ts";

// The collector keeps its port: a closed one can go to the next listener, even this host, whose answer would be an HTTP status.
function droppingCollector() {
	const server = createServer((socket) => socket.resetAndDestroy());
	return new Promise<{ close: () => Promise<void>; url: string }>((resolve, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", () => {
			const address = server.address();
			if (address === null || typeof address === "string") {
				reject(new Error("Expected a TCP collector address"));
				return;
			}
			resolve({
				close: promisify(server.close.bind(server)),
				url: `http://127.0.0.1:${address.port}`,
			});
		});
	});
}

export interface CollectorOptions {
	answer?: string;
	drops?: boolean;
	env?: Record<string, string>;
	status?: number | ((attempt: number) => number | undefined);
}

async function collectorUrl(state: HostState, options: CollectorOptions) {
	if (options.drops) {
		const dropping = await droppingCollector();
		state.cleanup.push(dropping.close);
		return dropping.url;
	}
	const receiver = await otlpReceiver(options.status, options.answer);
	state.receiver = receiver;
	state.cleanup.push(receiver.close);
	return receiver.url;
}

export function receivesTraces(state: HostState, options: CollectorOptions) {
	return io(async () => {
		const url = await collectorUrl(state, options);
		Object.assign(state.env, { "OTEL_EXPORTER_OTLP_ENDPOINT": `${url}/base/` }, options.env);
	});
}

export function collector(options: CollectorOptions = {}) {
	const description = options.drops ? "a loopback OTLP collector drops each connection unanswered" : "a loopback OTLP collector receives host traces";
	return host.trait("configured", description, (state) => receivesTraces(state, options));
}
