import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Config, Effect, Schema } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { databaseProbe } from "#test/databaseProbe.ts";
import { linkStarterModules } from "#test/starterModules.ts";

export const appScript = Effect.fn("CreateAppStory.appScript")(function* (
	app: string,
	script: string,
	args: readonly string[] = [],
	environment: readonly string[] = [],
) {
	if (!existsSync(join(app, "node_modules"))) {
		linkStarterModules(app);
	}
	const manifest = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Struct({ scripts: Schema.Record(Schema.String, Schema.String) })))(
		readFileSync(join(app, "package.json"), "utf8"),
	);
	return yield* runCommand(
		"env",
		[
			"-u",
			"TEST_DATABASE_URL",
			"-u",
			"DATABASE_URL",
			"-u",
			"PLATFORM_SQL_TEST_DATABASE_URL",
			`PATH=${join(app, "node_modules/.bin")}:${yield* Config.String("PATH")}`,
			"NODE_OPTIONS=--conditions=@shivaedev/source",
			...environment,
			"sh",
			"-c",
			`${manifest.scripts[script]} "$@"`,
			script,
			...args,
		],
		{ cwd: app },
	);
});

export function installDatabaseProbe(app: string) {
	const environment = join(app, ".env.local");
	const line = "PLATFORM_SQL_TEST_DATABASE_URL=postgresql://invalid:invalid@127.0.0.1:1/invalid";
	if (!readFileSync(environment, "utf8").split("\n").includes(line)) {
		writeFileSync(environment, `${line}\n`, { flag: "a" });
	}
	writeFileSync(
		join(app, "environment.config.ts"),
		'export default { resolve: { conditions: ["@shivaedev/source"] }, ssr: { resolve: { conditions: ["@shivaedev/source"] } }, test: { include: ["src/environment.test.ts"] } };\n',
	);
	writeFileSync(join(app, "src/environment.test.ts"), databaseProbe());
}

export function workspaceConditions(app: string, starter: string) {
	for (const path of [
		"tsconfig.json",
		"vite.config.ts",
		"vitest.config.ts",
		"src/server/dev.ts",
		"src/test-support/admin/command.ts",
		"src/test-support/deployChild.ts",
		"src/test-support/developmentServer.ts",
	]) {
		writeFileSync(join(app, path), readFileSync(join(starter, path)));
	}
}
