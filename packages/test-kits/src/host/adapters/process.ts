import { Socket } from "node:net";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Effect, type Redacted } from "effect";
import { HostProcessError } from "#host/ProcessError.ts";

export interface HostProcessOptions {
	readonly args?: readonly string[];
	readonly cwd?: string;
	readonly databaseUrl?: Redacted.Redacted<string>;
	readonly env?: NodeJS.ProcessEnv;
	readonly execArgv?: readonly string[];
	readonly module: string | URL;
}

// The host runs its module on the same Node as the parent, with only the Node options the caller gives.
export function hostCommand(options: HostProcessOptions) {
	const module = typeof options.module === "string" ? options.module : fileURLToPath(options.module);
	return [process.execPath, [...(options.execArgv ?? []), module, ...(options.args ?? [])]] as const;
}

export function sendHostMessage(message: unknown, operation: "launch" | "signal" | "readout") {
	return Effect.tryPromise({
		catch: (cause) => new HostProcessError({ cause, operation }),
		try: () => sent(message),
	});
}

let channel: Socket | undefined;

// The parent opens a two-way channel on descriptor 3. Unreferenced, it lets a host that has finished its work exit.
export function parentChannel() {
	if (channel === undefined) {
		channel = new Socket({ fd: 3, readable: true, writable: true });
		channel.setEncoding("utf8");
		channel.unref();
	}
	return channel;
}

function sent(message: unknown) {
	return new Promise<void>((resolve, reject) => {
		parentChannel().write(`${JSON.stringify(message)}\n`, (error) => (error === undefined || error === null ? resolve() : reject(error)));
	});
}

export function sendHostReady(url: string) {
	return sendHostMessage({ pid: process.pid, type: "host-ready", url }, "launch");
}

export function waitForSignal(delivered: NodeJS.Signals, announcement: unknown) {
	return Effect.tryPromise({
		catch: (cause) => new HostProcessError({ cause, operation: "launch" }),
		try: (signal) =>
			new Promise<void>((resolve, reject) => {
				function cleanup() {
					process.off(delivered, received);
					signal.removeEventListener("abort", aborted);
				}
				function failed(cause: unknown) {
					cleanup();
					reject(cause);
				}
				function received() {
					cleanup();
					resolve();
				}
				function aborted() {
					failed(signal.reason);
				}
				process.once(delivered, received);
				signal.addEventListener("abort", aborted, { once: true });
				if (signal.aborted) {
					aborted();
				} else {
					void sent(announcement).catch(failed);
				}
			}),
	});
}

export function hostResponse(url: string, path: string) {
	return Effect.tryPromise({
		catch: (cause) => new HostProcessError({ cause, operation: "request" }),
		try: async (signal) => {
			const response = await fetch(new URL(path, url), { redirect: "manual", signal });
			return { body: await response.text(), headers: Object.fromEntries(response.headers), status: response.status };
		},
	});
}
