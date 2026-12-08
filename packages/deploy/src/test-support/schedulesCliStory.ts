import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const cli = fileURLToPath(new URL("../cli.ts", import.meta.url));
const declaration = `export const postgresSchedules = { backupKinds: ["DAILY"], autoUpdates: { type: "minor", schedule: [] } };\n`;

function without(environment: Record<string, string>, names: string[]): Record<string, string> {
	return Object.fromEntries(Object.entries(environment).filter(([name]) => !names.includes(name)));
}

export const schedulesCli = storyKit({
	create: (): { environment: Record<string, string> } => ({
		environment: {
			"RAILWAY_API_TOKEN": "railway-token",
			"RAILWAY_ENVIRONMENT_ID": "environment-1",
			"RAILWAY_POSTGRES_VOLUME_INSTANCE_ID": "volume-instance-1",
			"RAILWAY_SERVICE_ID": "service-1",
		},
	}),
	layer: NodeServices.layer,
	name: "Postgres schedules CLI",
	stages: ["environment"],
	verbs: (engine, story) => ({
		run: (args: string[]) =>
			Effect.gen(function* () {
				story.tell(`run the schedules CLI with ${args.length === 0 ? "no arguments" : args.join(" ")}`);
				const directory = yield* Effect.acquireRelease(
					Effect.sync(() => mkdtempSync(join(tmpdir(), "postgres-schedules-cli-"))),
					(created) => Effect.sync(() => rmSync(created, { force: true, recursive: true })),
				);
				const config = join(directory, "schedules.ts");
				writeFileSync(config, declaration);
				const result = yield* runCommand(process.execPath, ["--conditions=@shivaedev/source", cli, "--config", config, ...args], {
					env: engine.environment,
				}).pipe(Effect.timeout("20 seconds"));
				return result.exitCode === 0 ? "succeeded" : result.stderr;
			}).pipe(Effect.scoped),
	}),
});

export const projectToken = schedulesCli.trait("environment", "the app sets only a project token in RAILWAY_TOKEN", (engine) => {
	engine.environment = { ...without(engine.environment, ["RAILWAY_API_TOKEN"]), "RAILWAY_TOKEN": "railway-token" };
});

export const noTarget = schedulesCli.trait("environment", "the app sets no service or volume instance variables", (engine) => {
	engine.environment = without(engine.environment, ["RAILWAY_SERVICE_ID", "RAILWAY_POSTGRES_VOLUME_INSTANCE_ID"]);
});
