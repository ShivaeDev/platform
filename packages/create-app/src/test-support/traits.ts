import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Effect } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";
import { application, type Flag } from "#test/application.ts";
import { generateApp } from "#test/generate.ts";
import { templateSource } from "#test/templateSource.ts";

export const configuredIdentity = application.trait("workspace", "the user's global Git config names App Author <author@example.com>", (engine) => {
	const config = join(engine.root, "global.gitconfig");
	writeFileSync(config, "[user]\n\tname = App Author\n\temail = author@example.com\n");
	engine.environment.push(`GIT_CONFIG_GLOBAL=${config}`);
});

export const guessableEmail = application.trait(
	"workspace",
	"Git has no configured identity, but EMAIL=guessed@example.com would let it guess one",
	(engine) => {
		engine.environment.push("EMAIL=guessed@example.com");
	},
);

export const installedPackageManager = application.trait(
	"workspace",
	"pnpm refuses to run when the app pins a version other than the installed one",
	(engine) => {
		engine.environment.push("PNPM_CONFIG_PM_ON_FAIL=error");
	},
);

export function qualityGateExits(code: number) {
	return application.trait(
		"installation",
		`pnpm run setup installs the workspace Quality engine and its hook; Quality's format, baseline prune and pre-commit gate only record that they ran, and the gate exits with ${code}`,
		(engine) => {
			engine.options = { ...engine.options, stubbedQualityExit: code };
		},
	);
}

export const missingGit = application.trait("installation", "Git is not on the PATH", (engine) => {
	engine.options = { ...engine.options, gitAvailable: false };
});

export const enclosingRepository = application.trait("workspace", "the workspace is a Git repository without commits", function* (engine) {
	const result = yield* isolatedGit(engine.root, ["init", "--quiet"]);
	if (result.exitCode !== 0) {
		return yield* Effect.die(new Error(result.stderr));
	}
});

export const installationFails = application.trait("installation", "pnpm run setup exits with 7", (engine) => {
	engine.options = { ...engine.options, installationExit: 7 };
});

export function emptyFolder(name: string) {
	return application.trait("workspace", `${name} is an empty folder`, (engine) => {
		mkdirSync(join(engine.root, name));
	});
}

function writeFiles(folder: string, files: Readonly<Record<string, string>>) {
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(folder, path)), { recursive: true });
		writeFileSync(join(folder, path), content);
	}
}

export function workspaceHolds(files: Readonly<Record<string, string>>) {
	return application.trait("workspace", `the workspace holds ${Object.keys(files).join(", ")}`, (engine) => writeFiles(engine.root, files));
}

export function templateHolds(files: Readonly<Record<string, string>>) {
	return application.trait("template", `the template holds ${Object.keys(files).join(", ")}`, (engine) => {
		engine.source = templateSource(dirname(dirname(engine.cli)));
		engine.source.files(files);
	});
}

export function generated(folder: string, ...flags: readonly Flag[]) {
	return application.trait("generated", `create-app ${[folder, ...flags].join(" ")} created the app`, (engine) =>
		generateApp(engine, [folder, ...flags]),
	);
}

export const fullAppToCompare = application.trait("generated", "create-app full/my-app --no-git created a full app to compare with", (engine) =>
	generateApp(engine, ["full/my-app", "--no-git"]),
);

export function appAdds(path: string, content: string) {
	return application.trait("app", `the app adds ${path} holding ${JSON.stringify(content)}`, (engine) =>
		writeFiles(join(engine.root, engine.app), { [path]: content }),
	);
}
