import { randomUUID } from "node:crypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, PlatformError, Predicate, Schedule } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { TestClock } from "effect/testing";
import { rewriteCommand } from "@shivaedev/test-kits/process/commands.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { localPostgres } from "#server/localPostgres.ts";
import { runCommand } from "#server/runCommand.ts";
import { environmentGate } from "#test/environmentGate.ts";

const CONTAINER = "development-postgres";
const setup = localPostgres({ "DOCKER_HOST": "unix:///var/run/docker.sock" });

// The developer's own shared container may run on this machine, so the story's container gets another name, volume and port.
function redirected(arg: string, name: string) {
	return arg === "publish=55432" ? `name=^/${name}$` : arg.replace("127.0.0.1:55432:", "127.0.0.1::").replace(CONTAINER, name);
}

export const managedContainer = storyKit({
	clock: "test",
	*create() {
		const real = yield* ChildProcessSpawner.ChildProcessSpawner;
		const name = `local-postgres-story-${randomUUID()}`;
		const spawner = ChildProcessSpawner.make((command) => {
			if (command._tag === "StandardCommand" && command.command === "docker") {
				return real.spawn(rewriteCommand(command, { args: command.args.filter(Predicate.isString).map((arg) => redirected(arg, name)) }));
			}
			return Effect.fail(PlatformError.systemError({ _tag: "NotFound", method: "spawn", module: "ChildProcess", pathOrDescriptor: "psql" }));
		});
		yield* Effect.addFinalizer(() =>
			runCommand("docker", ["rm", "--force", name]).pipe(Effect.andThen(runCommand("docker", ["volume", "rm", "--force", name])), Effect.orDie),
		);
		return { name, spawner };
	},
	layer: NodeServices.layer,
	name: "managed PostgreSQL container",
	runIf: await environmentGate("a local Docker daemon", "docker", ["--host=unix:///var/run/docker.sock", "info"]),
	stages: [],
	verbs(engine, story) {
		function sql(query: string) {
			return runCommand("docker", ["exec", engine.name, "psql", "-U", "postgres", "-h", "127.0.0.1", "-qAt", "-c", query]);
		}
		function inspected(format: string) {
			return Effect.map(runCommand("docker", ["inspect", "--format", format, engine.name]), (value) => value.replaceAll(engine.name, CONTAINER));
		}
		return {
			connectionLimit: () => sql("SHOW max_connections"),
			dataMount: () => inspected("{{range .Mounts}}{{.Type}} {{.Name}} at {{.Destination}}{{end}}"),
			identity: () => inspected("{{.Id}}"),
			limitConnections: Effect.fn("ManagedContainer.limitConnections")(function* (limit: number) {
				story.tell(`the container now allows ${limit} connections`);
				yield* sql(`ALTER SYSTEM SET max_connections = ${limit}`);
				yield* runCommand("docker", ["restart", engine.name]);
				yield* TestClock.withLive(Effect.retry(sql("SELECT 1"), { schedule: Schedule.spaced("100 millis"), times: 100 }));
			}),
			publishedAddress: () => inspected('{{(index .NetworkSettings.Ports "5432/tcp" 0).HostIp}}'),
			rows: () => sql("SELECT value FROM kept"),
			saves: (row: string) => sql(`CREATE TABLE kept (value text NOT NULL); INSERT INTO kept VALUES ('${row}')`),
			setUp: () => {
				story.tell("setup starts PostgreSQL");
				return TestClock.withLive(setup.startPostgres()).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, engine.spawner));
			},
			startedAt: () => inspected("{{.State.StartedAt}}"),
		};
	},
});
