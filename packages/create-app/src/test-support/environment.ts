import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Config, Effect, Schema } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { linkStarterModules } from "#test/starterModules.ts";

export const appScript = Effect.fn("CreateAppStory.appScript")(function* (app: string, script: string, args: readonly string[] = []) {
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
			"sh",
			"-c",
			`${manifest.scripts[script]} "$@"`,
			script,
			...args,
		],
		{ cwd: app },
	);
});

export function workspaceConditions(app: string, starter: string) {
	for (const path of ["tsconfig.json", "vite.config.ts", "vitest.config.ts", "src/server/dev.ts"]) {
		writeFileSync(join(app, path), readFileSync(join(starter, path)));
	}
}
