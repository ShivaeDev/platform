import { Effect, FileSystem, Path } from "effect";
import { renderTemplate, writeGeneration } from "@shivaedev/create-app/generation.ts";
import { historicalTemplate } from "@shivaedev/create-app/historicalTemplate.ts";
import { appTemplate } from "@shivaedev/create-app/template.ts";
import { command, requireThat } from "#package-check/io.ts";

export const HOME = "src/client/Home.tsx";

export function customized(home: string): string {
	return home.replace("Your app", "Our customized app");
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
	yield* command(app, "git", ["reset", "--hard", "HEAD"]);
	yield* command(app, "git", ["rm", "--quiet", "-r", "--", ".", ":!.agents", ":!.claude", ":!CLAUDE.md"]);
	yield* renderTemplate(app, template, path.basename(app));
	yield* writeGeneration(app, { name: path.basename(app), version });
	const home = path.join(app, HOME);
	const original = yield* fs.readFileString(home);
	yield* requireThat(original.includes("Your app"), "The previous starter must have a home-page heading to customize.");
	yield* fs.writeFileString(home, customized(original));
	yield* command(app, "git", ["add", "--all"]);
	const tree = (yield* command(app, "git", ["write-tree"])).trim();
	// Construct historical fixture history without rerunning setup or hooks against the retained current dependencies.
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
});
