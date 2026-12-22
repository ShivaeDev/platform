import { Effect, PlatformError, Predicate } from "effect";
import { ChildProcessSpawner, type CommandLine } from "effect/process";
import { type CommandChange, rewriteCommand } from "@shivaedev/test-kits/process/commands.ts";
import { LOCAL_SERVER, localPostgres } from "#server/localPostgres.ts";
import { dockerScript } from "#test/dockerScript.ts";
import { scriptedProcess } from "#test/scriptedProcess.ts";

export function databaseUrl(name: string) {
	return `${LOCAL_SERVER}/${name}`;
}

export const SERVER = databaseUrl("postgres");

export interface PostgresEngine {
	appDatabase: string | undefined;
	calls: (readonly string[])[];
	environment: { "DOCKER_CONTEXT"?: string | undefined; "DOCKER_HOST"?: string | undefined };
	failure: unknown;
	hostClient?: (args: readonly CommandLine.Word[]) => CommandChange;
	hostPsql: boolean;
	manager: ReturnType<typeof localPostgres>;
	mode: "scripted" | "real";
	outcome: string | undefined;
	plan: Parameters<typeof dockerScript>[0][number][];
	queryRole: string | undefined;
	realSpawner: ChildProcessSpawner.ChildProcessSpawner["Service"];
	spawner: ChildProcessSpawner.ChildProcessSpawner["Service"];
	tell: ((line: string) => void) | undefined;
}

export const createPostgres = Effect.gen(function* () {
	const realSpawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const environment: PostgresEngine["environment"] = { "DOCKER_HOST": "unix:///var/run/docker.sock" };
	const engine: PostgresEngine = {
		appDatabase: undefined,
		calls: [],
		environment,
		failure: undefined,
		hostPsql: false,
		manager: localPostgres(environment),
		mode: "scripted",
		outcome: undefined,
		plan: [],
		queryRole: undefined,
		realSpawner,
		spawner: realSpawner,
		tell: undefined,
	};
	return engine;
});

export function usingCli<A, E, R>(engine: PostgresEngine, effect: Effect.Effect<A, E, R>) {
	return Effect.provideService(effect, ChildProcessSpawner.ChildProcessSpawner, engine.spawner);
}

export function connectCli(engine: PostgresEngine) {
	const script = dockerScript(engine.plan);
	engine.spawner = ChildProcessSpawner.make(
		Effect.fn("PostgresEngine.spawn")(function* (command) {
			if (command._tag !== "StandardCommand") {
				return yield* Effect.die(new Error("The local setup kit expects a single command"));
			}
			const file = command.command;
			const args = command.args.filter(Predicate.isString);
			engine.calls.push([file, ...args]);
			if (file === "psql" && !engine.hostPsql) {
				return yield* PlatformError.systemError({
					_tag: "NotFound",
					method: "spawn",
					module: "ChildProcess",
					pathOrDescriptor: "psql",
				});
			}
			if (engine.mode === "real") {
				return yield* engine.realSpawner.spawn(
					file === "psql" && engine.hostClient ? rewriteCommand(command, engine.hostClient(command.args)) : command,
				);
			}
			engine.tell?.(`Docker ${args.join(" ")}`);
			const result = yield* Effect.sync(() => {
				if (file !== "docker") {
					throw new Error(`Unexpected executable: ${file}`);
				}
				return script.run(args);
			});
			return scriptedProcess(result);
		}),
	);
}
