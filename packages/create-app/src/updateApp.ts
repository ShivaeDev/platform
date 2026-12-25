import { join, relative, resolve } from "node:path";
import { Console, Effect, FileSystem, Schema } from "effect";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { GENERATION_FILE, Generation, readTemplate, writeGeneration } from "#generation.ts";
import { historicalTemplate } from "#historicalTemplate.ts";
import { reportBreaking } from "#reportBreaking.ts";
import { starterPatch } from "#starterPatch.ts";
import { appTemplate, type Template } from "#template.ts";
import { updateChecks } from "#updateChecks.ts";
import { updateManifest, withoutManifest } from "#updateManifest.ts";
import { appWorkspace, updatePins } from "#updatePins.ts";
import { withKeptFiles } from "#withKeptFiles.ts";

const applyPatch = Effect.fn("CreateApp.applyPatch")(function* (
	target: string,
	repository: string,
	patch: Effect.Success<ReturnType<typeof starterPatch>>,
) {
	const prefix = relative(repository, target);
	if (!patch.empty) {
		const result = yield* runCommand("git", ["apply", "--3way", ...(prefix ? [`--directory=${prefix}`] : []), patch.path], { cwd: repository });
		if (result.exitCode !== 0) {
			const conflicts = (yield* commandOutput("git", ["diff", "--name-only", "--diff-filter=U", "--", "."], { cwd: target })).trim();
			if (!conflicts) {
				return yield* new CreateAppError({ message: result.stderr.trim() });
			}
		}
	}
	if (patch.conflicts.length > 0) {
		yield* commandOutput("git", ["update-index", "-z", "--index-info"], {
			cwd: repository,
			input: patch.conflicts.map((conflict) => conflict.indexInfo).join(""),
		});
	}
});

const applyChanges = Effect.fn("CreateApp.applyChanges")(function* (
	target: string,
	repository: string,
	patch: Effect.Success<ReturnType<typeof starterPatch>>,
	current: Template,
) {
	const starterChanged = !patch.empty || patch.conflicts.length > 0;
	if (starterChanged) {
		yield* applyPatch(target, repository, patch);
	}
	yield* updatePins(target, current);
	if (starterChanged && (yield* commandOutput("git", ["diff", "--cached", "--name-only", "--", "."], { cwd: target })).trim() === "") {
		return yield* new CreateAppError({ message: "The starter delta applied no changes. The generation record is unchanged." });
	}
});

export const updateApp = Effect.fn("CreateApp.updateApp")(function* (folder: string, templatePath: string, version: string) {
	return yield* Effect.scoped(
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const target = resolve(folder);
			const repository = (yield* commandOutput("git", ["rev-parse", "--show-toplevel"], { cwd: target })).trim();
			if ((yield* commandOutput("git", ["status", "--porcelain", "--", "."], { cwd: target })).trim() !== "") {
				return yield* new CreateAppError({ message: "Refusing to update a dirty working tree. Commit or stash your changes first." });
			}
			const generation = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Generation))(
				yield* fs.readFileString(join(target, GENERATION_FILE)),
			);
			const directory = yield* fs.makeTempDirectoryScoped({ prefix: "create-app-update-" });
			const current = yield* readTemplate(templatePath);
			const previous = generation.version === version ? current : yield* historicalTemplate(directory, generation.version);
			const workspace = yield* appWorkspace(target);
			// An app that removed the notes example is updated like one created without it.
			const minimal = generation.minimal === true || !(yield* fs.exists(join(target, "src/modules/notes")));
			const before = yield* appTemplate(previous, minimal, workspace);
			const after = yield* withKeptFiles(target, before, yield* appTemplate(current, minimal, workspace));
			const patch = yield* starterPatch(target, directory, generation.name, withoutManifest(before), withoutManifest(after));
			yield* updateManifest(target, before, after);
			yield* applyChanges(target, repository, patch, current);
			yield* writeGeneration(target, { ...generation, version });
			const failures = yield* updateChecks(target);
			yield* reportBreaking(target, workspace);
			if (patch.conflicts.length > 0) {
				failures.push(
					`Starter deletions conflict with app changes:\n${patch.conflicts.map((conflict) => conflict.path).join("\n")}\nKeep a file with git add -- <path>, or accept its deletion with git rm -- <path>.`,
				);
			}
			if (failures.length > 0) {
				return yield* new CreateAppError({
					message: `Recorded create-app ${version}. Finish the update before committing:\n${failures.join("\n\n")}`,
				});
			}
			yield* Console.log(`Applied create-app ${version}. Install and typecheck passed. Review the changes and commit when ready.`);
		}),
	);
});
