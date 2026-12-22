import { Effect, Fiber } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { POSTGRES_IMAGE } from "#server/localContainer.ts";
import { localPostgres } from "#server/localPostgres.ts";
import { createMachine, dockerChanges, dockerCommands, type MachineEngine, machineSpawner } from "#test/machineEngine.ts";
import { outcomeOf } from "#test/outcomeOf.ts";

type Setup = ReturnType<typeof localPostgres>;
type SetupError = Effect.Error<ReturnType<Setup["prepareDatabases" | "sql" | "startPostgres"]>>;

// The machine is a script: its Docker, psql and PostgreSQL answer as real ones did, so a story can hold versions and faults that CI does not have.
export const machine = storyKit({
	clock: "test",
	create: () => Effect.sync(createMachine),
	inspect: (engine) => engine,
	name: "developer's machine",
	stages: ["machine"],
	verbs(engine, story) {
		const act = Effect.fnUntraced(function* <A>(
			line: string,
			done: string,
			run: (setup: Setup) => Effect.Effect<A, SetupError, ChildProcessSpawner.ChildProcessSpawner>,
		) {
			story.tell(line);
			const setup = yield* outcomeOf(run(localPostgres(engine.environment)), done).pipe(
				Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, machineSpawner(engine)),
				Effect.forkScoped,
			);
			yield* TestClock.adjust("30 seconds");
			engine.outcome = yield* Fiber.join(setup);
		});
		return {
			commands: () => Effect.sync(() => engine.commands),
			connectionLimit: () => Effect.sync(() => engine.native?.maxConnections),
			dockerChanges: () => Effect.sync(() => dockerChanges(engine)),
			dockerCommands: () => Effect.sync(() => dockerCommands(engine)),
			outcome: () => Effect.sync(() => engine.outcome),
			prepare: (urls: readonly string[]) => act(`setup prepares ${urls.join(" and ")}`, "prepared", (setup) => setup.prepareDatabases(urls)),
			query: (url: string) => act(`a script queries ${url}`, "answered", (setup) => setup.sql(url, "SELECT 1")),
			start: (url?: string) => act("setup starts PostgreSQL", "started", (setup) => setup.startPostgres(url)),
		};
	},
});

function given(line: string, apply: (engine: MachineEngine) => void) {
	return machine.trait("machine", line, apply);
}

export function nativeServer(version: string) {
	return given(`PostgreSQL ${version} runs without a container and allows 100 connections`, (engine) => {
		engine.native = { maxConnections: 100, refusals: 0, version };
	});
}

export const dockerNotInstalled = given("Docker is not installed", (engine) => {
	engine.docker = "not installed";
});

export const dockerNotRunning = given("the Docker daemon is not running", (engine) => {
	engine.docker = "not running";
});

export function stoppedContainer({ image = POSTGRES_IMAGE, refusals }: { readonly image?: string; readonly refusals: number }) {
	return given(`the shared container of ${image} is stopped, and refuses ${refusals} connections once it starts`, (engine) => {
		engine.container = { image, running: false, server: { maxConnections: 500, refusals, version: "18.6" } };
	});
}

export function selectedDockerContext(name: string, endpoint: string) {
	return given(`DOCKER_CONTEXT selects ${name} at ${endpoint}, beside a local DOCKER_HOST`, (engine) => {
		engine.contexts[name] = endpoint;
		engine.environment = { ...engine.environment, "DOCKER_CONTEXT": name };
	});
}
