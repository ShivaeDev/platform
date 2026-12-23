import { tracingChannel } from "node:diagnostics_channel";
import { registerHooks } from "node:module";
import { Socket } from "node:net";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { isMainThread } from "node:worker_threads";
import { foundWorker } from "@shivaedev/environment/adapters/foundWorker.ts";
import { LISTENING_REPORT, WORKER_REPORT } from "#reports.ts";

// The development runner preloads this into a host and reads from descriptor 3 which files the host is made of, when it listens and whether the app has a worker. Node hands the preload on to the host's worker threads and child processes, where that descriptor is something else.
if (isMainThread && process.ppid === Number(new URL(import.meta.url).searchParams.get("runner"))) {
	const channel = new Socket({ fd: 3 });
	channel.unref();
	// The runner keeps its end open as long as it lives. A runner that is killed cannot end its hosts, so they end themselves.
	channel.on("error", () => channel.destroy());
	channel.once("close", () => process.kill(process.pid, "SIGTERM"));
	channel.resume();
	tracingChannel("net.server.listen").asyncEnd.subscribe(() => channel.write(`${LISTENING_REPORT}\n`));
	foundWorker.subscribe(() => channel.write(`${WORKER_REPORT}\n`));
	const reported = new Set<string>();

	registerHooks({
		resolve(specifier, context, nextResolve) {
			const resolved = nextResolve(specifier, context);
			if (resolved.url.startsWith("file:") && !resolved.url.includes("/node_modules/") && !reported.has(resolved.url)) {
				reported.add(resolved.url);
				channel.write(`${fileURLToPath(resolved.url)}\n`);
			}
			return resolved;
		},
	});
}
