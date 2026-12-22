import { Effect, PlatformError, Predicate } from "effect";
import { ChildProcessSpawner } from "effect/process";
import type { DockerEnvironment } from "#server/dockerEnvironment.ts";
import { scriptedProcess } from "#test/scriptedProcess.ts";

const READS = new Set(["container", "context", "exec", "info", "inspect", "ps"]);
const REFUSED = 'psql: error: connection to server at "127.0.0.1", port 5432 failed: Connection refused';

interface Server {
	maxConnections: number;
	refusals: number;
	readonly version: string;
}

export interface MachineEngine {
	readonly commands: string[][];
	container?: { readonly image: string; running: boolean; readonly server: Server };
	readonly contexts: Record<string, string>;
	docker: "answers" | "not installed" | "not running";
	environment: DockerEnvironment;
	native?: Server;
	outcome?: string;
}

export function createMachine(): MachineEngine {
	return { commands: [], contexts: {}, docker: "answers", environment: { "DOCKER_HOST": "unix:///var/run/docker.sock" } };
}

export function dockerCommands(engine: MachineEngine) {
	return engine.commands.filter(([file, command]) => file === "docker" && command !== "context").map((command) => command.join(" "));
}

export function dockerChanges(engine: MachineEngine) {
	return engine.commands.filter(([file, command]) => file === "docker" && !READS.has(command ?? "")).map((command) => command.join(" "));
}

function answer(server: Server, args: readonly string[]) {
	if (server.refusals > 0) {
		server.refusals -= 1;
		return new Error(REFUSED);
	}
	const query = args[args.indexOf("-c") + 1];
	if (query === "ALTER SYSTEM SET max_connections = 500") {
		server.maxConnections = 500;
	}
	return query === "SHOW server_version" ? server.version : String(server.maxConnections);
}

function docker(engine: MachineEngine, args: readonly string[]) {
	const [command = "", ...rest] = args;
	const { container } = engine;
	if (command === "context") {
		return engine.contexts[rest[1] ?? ""] ?? new Error("context not found");
	}
	if (engine.docker === "not running") {
		return new Error("Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?");
	}
	if (command === "start" && container) {
		container.running = true;
	}
	if (command === "exec" && container) {
		return answer(container.server, rest);
	}
	if (command === "inspect" && container) {
		return container.image;
	}
	const listed = command === "container" ? container : container?.running && command === "ps";
	return listed ? "container-id" : "";
}

export function machineSpawner(engine: MachineEngine) {
	return ChildProcessSpawner.make((command) => {
		if (command._tag !== "StandardCommand") {
			return Effect.die(new Error("Setup runs single commands"));
		}
		const args = command.args.filter(Predicate.isString);
		engine.commands.push([command.command, ...args]);
		if (command.command === "psql" && engine.native) {
			return Effect.succeed(scriptedProcess(answer(engine.native, args)));
		}
		if (command.command === "docker" && engine.docker !== "not installed") {
			return Effect.succeed(scriptedProcess(docker(engine, args)));
		}
		return Effect.fail(PlatformError.systemError({ _tag: "NotFound", method: "spawn", module: "ChildProcess", pathOrDescriptor: command.command }));
	});
}
