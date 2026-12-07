import { type ChildProcess, type ForkOptions, fork } from "node:child_process";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Effect, Option, type Redacted, Schema } from "effect";
import { HostProcessError } from "#host/ProcessError.ts";

export interface HostProcessOptions {
	readonly args?: readonly string[];
	readonly cwd?: string;
	readonly databaseUrl?: Redacted.Redacted<string>;
	readonly env?: NodeJS.ProcessEnv;
	readonly execArgv?: readonly string[];
	readonly module: string | URL;
}

export function forkHost(options: HostProcessOptions, databaseUrl?: string) {
	const settings: ForkOptions = {
		cwd: options.cwd,
		env: databaseUrl === undefined ? options.env : { ...options.env, "DATABASE_URL": databaseUrl },
		execArgv: [...(options.execArgv ?? [])],
		stdio: ["ignore", "ignore", "inherit", "ipc"],
	};
	return fork(typeof options.module === "string" ? options.module : fileURLToPath(options.module), [...(options.args ?? [])], settings);
}

export function receiveHostMessage<A>(child: ChildProcess, schema: Schema.Codec<A>, operation: "launch" | "signal" | "readout", action?: () => void) {
	return Effect.tryPromise({
		catch: (cause) => new HostProcessError({ cause, operation }),
		try: (signal) => nextMessage(child, schema, signal, action),
	});
}

function nextMessage<A>(child: ChildProcess, schema: Schema.Codec<A>, signal: AbortSignal, action?: () => void) {
	return new Promise<A>((resolve, reject) => {
		function cleanup() {
			child.off("message", message);
			child.off("exit", exited);
			child.off("error", failed);
			signal.removeEventListener("abort", aborted);
		}
		function failed(cause: unknown) {
			cleanup();
			reject(cause);
		}
		function exited(code: number | null, delivered: NodeJS.Signals | null) {
			failed(new Error(`Host exited (${delivered ?? code}) before IPC acknowledgement`));
		}
		function aborted() {
			failed(signal.reason);
		}
		function message(value: unknown) {
			const decoded = Schema.decodeUnknownOption(schema)(value);
			if (Option.isSome(decoded)) {
				cleanup();
				resolve(decoded.value);
			}
		}
		child.on("message", message);
		child.once("exit", exited);
		child.once("error", failed);
		signal.addEventListener("abort", aborted, { once: true });
		if (signal.aborted) {
			aborted();
		} else if (child.exitCode !== null || child.signalCode !== null) {
			exited(child.exitCode, child.signalCode);
		} else {
			try {
				action?.();
			} catch (cause) {
				failed(cause);
			}
		}
	});
}

export function stopHost(child: ChildProcess) {
	return Effect.promise(() => {
		if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) {
			return Promise.resolve();
		}
		return new Promise<void>((resolve) => {
			child.once("exit", () => resolve());
			child.kill("SIGKILL");
		});
	});
}

export function sendHostMessage(message: unknown, operation: "launch" | "signal" | "readout") {
	return Effect.tryPromise({
		catch: (cause) => new HostProcessError({ cause, operation }),
		try: () => sent(message),
	});
}

function sent(message: unknown) {
	return new Promise<void>((resolve, reject) => {
		if (process.send === undefined) {
			reject(new Error("Host process needs a parent IPC channel"));
			return;
		}
		process.send(message, (error) => (error === null ? resolve() : reject(error)));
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
