import { tracingChannel } from "node:diagnostics_channel";
import { registerHooks } from "node:module";
import { Socket } from "node:net";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { LISTENING } from "#listening.ts";

// The development runner preloads this into a host and reads from descriptor 3 which files the host is made of and when it listens.
const channel = new Socket({ fd: 3 });
channel.unref();
// The runner keeps its end open as long as it lives. A runner that is killed cannot end its hosts, so they end themselves.
channel.on("error", () => channel.destroy());
channel.once("close", () => process.kill(process.pid, "SIGTERM"));
channel.resume();
tracingChannel("net.server.listen").asyncEnd.subscribe(() => channel.write(`${LISTENING}\n`));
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
