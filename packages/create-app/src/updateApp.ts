import { join, relative, resolve } from "node:path";
import { Console, Effect, FileSystem, Schema } from "effect";
import { commandOutput, runCommand } from "@shivaedev/command/runCommand.ts";
import { newer } from "#breakingEntries.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { GENERATION_FILE, Generation, readTemplate, writeGeneration } from "#generation.ts";
import { historicalTemplate } from "#historicalTemplate.ts";
import { installedFramework } from "#installedFramework.ts";
import { moveGuideLinks } from "#moveGuideLinks.ts";
import { raiseSharedWorkflow } from "#raiseSharedWorkflow.ts";
import { besideScreens, isReactApp, LAST_REACT } from "#reactApp.ts";
import { reportBreaking } from "#reportBreaking.ts";
import { starterPatch } from "#starterPatch.ts";
import { appTemplate, type Template } from "#template.ts";
import { updateChecks } from "#updateChecks.ts";
import { updateManifest, withoutManifest } from "#updateManifest.ts";
import { appWorkspace, updatePins } from "#updatePins.ts";
import { withKeptFiles } from "#withKeptFiles.ts";
import { withKeptVolume } from "#withKeptVolume.ts";

const RELEASE_AGE = /^minimumReleaseAge:/mu;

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

const mergeStarter = Effect.fn("CreateApp.mergeStarter")(function* (target: string, repository: string, current: Template, version: string) {
	const fs = yield* FileSystem.FileSystem;
	const generation = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Generation))(yield* fs.readFileString(join(target, GENERATION_FILE)));
	const directory = yield* fs.makeTempDirectoryScoped({ prefix: "create-app-update-" });
	const previous = generation.version === version ? current : yield* historicalTemplate(directory, generation.version);
	const workspace = yield* appWorkspace(target);
	// An app that removed the notes example is updated like one created without it.
	const minimal = generation.minimal === true || !(yield* fs.exists(join(target, "src/modules/notes")));
	const was = yield* appTemplate(previous, minimal, workspace);
	const now = yield* appTemplate(current, minimal, workspace);
	const onReact = yield* isReactApp(target, current);
	const lastReact =
		onReact && newer(LAST_REACT, generation.version)
			? yield* appTemplate(yield* historicalTemplate(directory, LAST_REACT), minimal, workspace)
			: undefined;
	const { after: next, before } = onReact ? yield* besideScreens(was, now, lastReact) : { after: now, before: was };
	const after = yield* withKeptVolume(before, yield* withKeptFiles(target, before, next));
	const patch = yield* starterPatch(target, directory, generation.name, withoutManifest(before), withoutManifest(after));
	yield* updateManifest(target, before, after);
	yield* applyChanges(target, repository, patch, current);
	yield* writeGeneration(target, { ...generation, version });
	if (onReact) {
		yield* Console.log(
			"This app draws with React and the starter with Effect UI now. Its screens, stories and their settings got what changed in the last starter with React, and get nothing newer.",
		);
	}
	return patch.conflicts.map((conflict) => conflict.path);
});

export const updateApp = Effect.fn("CreateApp.updateApp")(function* (folder: string, templatePath: string, version: string) {
	const fs = yield* FileSystem.FileSystem;
	const target = resolve(folder);
	const repository = (yield* commandOutput("git", ["rev-parse", "--show-toplevel"], { cwd: target })).trim();
	if ((yield* commandOutput("git", ["status", "--porcelain", "--", "."], { cwd: target })).trim() !== "") {
		return yield* new CreateAppError({ message: "Refusing to update a dirty working tree. Commit or stash your changes first." });
	}
	const current = yield* readTemplate(templatePath);
	const workspace = yield* appWorkspace(target);
	const before = yield* installedFramework(target);
	const generated = yield* fs.exists(join(target, GENERATION_FILE));
	const deletions = generated ? yield* mergeStarter(target, repository, current, version) : [];
	if (!generated) {
		yield* updatePins(target, current);
		yield* raiseSharedWorkflow(target, current);
		yield* Console.log(
			`This app has no ${GENERATION_FILE}, so only its packages and Platform's CI workflow are raised and nothing of the starter is merged.`,
		);
	}
	if (!RELEASE_AGE.test(workspace) && RELEASE_AGE.test(yield* appWorkspace(target))) {
		yield* Console.log("pnpm now takes no version of a package before it is 7 days old: minimumReleaseAge in pnpm-workspace.yaml.");
	}
	yield* moveGuideLinks(target);
	const { after, failures, gone } = yield* updateChecks(target, before);
	yield* reportBreaking(target, { after, before, workspaceBefore: workspace }, gone);
	if (deletions.length > 0) {
		failures.push(
			`Starter deletions conflict with app changes:\n${deletions.join("\n")}\nKeep a file with git add -- <path>, or accept its deletion with git rm -- <path>.`,
		);
	}
	if (failures.length > 0) {
		return yield* new CreateAppError({
			message: `${generated ? "Recorded" : "Raised the packages to those of"} create-app ${version}. Finish the update before committing:\n${failures.join("\n\n")}`,
		});
	}
	yield* Console.log(
		`Applied create-app ${version}. Install, typecheck and lint passed. Run pnpm ready, and after a failed test only that file until it passes. Then review the changes and commit them.`,
	);
}, Effect.scoped);
