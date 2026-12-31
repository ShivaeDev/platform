import { Effect, FileSystem, Path } from "effect";
import { renderTemplate, writeGeneration } from "@shivaedev/create-app/generation.ts";
import { historicalTemplate } from "@shivaedev/create-app/historicalTemplate.ts";
import { appTemplate } from "@shivaedev/create-app/template.ts";
import { command, requireThat } from "#package-check/io.ts";

const WORDS = "[Placeholder] What people see first when they open your app.";

export const HOME = "src/client/HomePage.ts";

export function customized(home: string): string {
	return home.replace(WORDS, "Welcome to our own app.");
}

export const restoreStarter = Effect.fn("Published.restoreStarter")(function* (root: string, app: string, directory: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	// Until the next release the workspace has the same version as npm, and an update between equal versions compares nothing.
	const changelog = yield* fs.readFileString(path.join(root, "packages/create-app/CHANGELOG.md"));
	const version = [...changelog.matchAll(/^## (?<version>\S+)/gmu)][1]?.groups?.version ?? "";
	yield* Effect.log(`The app to upgrade comes from create-app ${version}.`);
	yield* fs.makeDirectory(directory);
	const template = yield* appTemplate(yield* historicalTemplate(directory, version));
	// The previous starter draws with React, and an update leaves the changes that its screens need to their owner.
	if (!template.some(({ path: file }) => file === HOME)) {
		return false;
	}
	yield* command(app, "git", ["reset", "--hard", "HEAD"]);
	yield* fs.remove(path.join(app, "src/generated"), { recursive: true });
	yield* command(app, "git", ["rm", "--quiet", "-r", "--", ".", ":!.agents", ":!.claude", ":!CLAUDE.md"]);
	yield* renderTemplate(app, template, path.basename(app));
	yield* writeGeneration(app, { name: path.basename(app), version });
	const home = path.join(app, HOME);
	const original = yield* fs.readFileString(home);
	yield* requireThat(original.includes(WORDS), "The previous starter must have a home page to customize.");
	yield* fs.writeFileString(home, customized(original));
	yield* command(app, "git", ["add", "--all"]);
	const tree = (yield* command(app, "git", ["write-tree"])).trim();
	const commit = (yield* command(app, "git", [
		"-c",
		"user.name=Starter Consumer",
		"-c",
		"user.email=starter@example.test",
		"commit-tree",
		tree,
		"-p",
		"HEAD",
		"-m",
		"Customize the historical starter",
	])).trim();
	yield* command(app, "git", ["update-ref", "HEAD", commit]);
	return true;
});
