import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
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
	name: "Postgres schedules CLI",
	stages: ["environment"],
	verbs: (engine, story) => ({
		run: (args: string[]) => {
			story.tell(`run the schedules CLI with ${args.length === 0 ? "no arguments" : args.join(" ")}`);
			const directory = mkdtempSync(join(tmpdir(), "postgres-schedules-cli-"));
			try {
				const config = join(directory, "schedules.ts");
				writeFileSync(config, declaration);
				execFileSync(process.execPath, ["--conditions=@shivaedev/source", cli, "--config", config, ...args], {
					env: engine.environment,
					stdio: "pipe",
					timeout: 20_000,
				});
				return "succeeded";
			} catch (error) {
				return String(Reflect.get(new Object(error), "stderr") ?? error);
			} finally {
				rmSync(directory, { force: true, recursive: true });
			}
		},
	}),
});

export const projectToken = schedulesCli.trait("environment", "the app sets only a project token in RAILWAY_TOKEN", (engine) => {
	engine.environment = { ...without(engine.environment, ["RAILWAY_API_TOKEN"]), "RAILWAY_TOKEN": "railway-token" };
});

export const noTarget = schedulesCli.trait("environment", "the app sets no service or volume instance variables", (engine) => {
	engine.environment = without(engine.environment, ["RAILWAY_SERVICE_ID", "RAILWAY_POSTGRES_VOLUME_INSTANCE_ID"]);
});
