import process from "node:process";
import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path, Schema } from "effect";
import { Yaml } from "effect/encoding";
import { isolatedGit, isolatedGitCommand } from "@shivaedev/test-story/server/isolatedGit.ts";
import { CLI, exec } from "#test/cli.ts";
import { writeFile } from "#test/fixture.ts";

const TEMPLATE = fileURLToPath(new URL("../../templates/sync-skills.yml", import.meta.url));
const BRANCH = "change-selection";
const JOB = "sync-skills";

const WorkflowStep = Schema.Struct({
	name: Schema.String,
	run: Schema.optional(Schema.String),
});

const Workflow = Schema.Struct({
	jobs: Schema.Record(Schema.String, Schema.Struct({ steps: Schema.Array(WorkflowStep) })),
});

const template = Effect.fn("SkillsWorkflow.template")(function* () {
	const text = yield* (yield* FileSystem.FileSystem).readFileString(TEMPLATE);
	return yield* Schema.decodeUnknownEffect(Workflow)(yield* Effect.fromResult(Yaml.parse(text)));
});

const job = Effect.flatMap(template(), ({ jobs }) => {
	const found = jobs[JOB];
	return found === undefined ? Effect.die(new Error(`The workflow template has no job named ${JOB}`)) : Effect.succeed(found);
});

function step(name: string) {
	return Effect.flatMap(job, ({ steps }) => {
		const found = steps.find((candidate) => candidate.name === name);
		return found === undefined ? Effect.die(new Error(`The workflow template has no step named ${name}`)) : Effect.succeed(found);
	});
}

function git(cwd: string, ...args: readonly string[]) {
	return Effect.flatMap(isolatedGit(cwd, ["-c", "user.name=Contributor", "-c", "user.email=contributor@example.com", ...args]), (result) =>
		result.exitCode === 0 ? Effect.succeed(result.stdout) : Effect.die(new Error(`git ${args.join(" ")} failed: ${result.stderr}`)),
	);
}

export function runStep(repo: string, name: string) {
	return Effect.flatMap(step(name), ({ run }) => {
		if (run === undefined) {
			return Effect.die(new Error(`The workflow step ${name} has no run script`));
		}
		const [command, ...args] = isolatedGitCommand(["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", run]);
		return Effect.succeed(exec(command, args, repo));
	});
}

export const checkOutPullRequest = Effect.fn("SkillsWorkflow.checkOutPullRequest")(function* (repo: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const remote = yield* fs.makeTempDirectoryScoped({ prefix: "skills-remote-" });
	yield* writeFile(
		"node_modules/.bin/shivaedev-skills",
		`#!/bin/sh\nexec "${process.execPath}" --conditions=@shivaedev/source "${CLI}" "$@"\n`,
	)(repo);
	yield* fs.chmod(path.join(repo, "node_modules/.bin/shivaedev-skills"), 0o755);
	yield* writeFile(".gitignore", "node_modules\n")(repo);
	yield* git(remote, "init", "--bare", "--quiet");
	yield* git(repo, "init", "--quiet", `--initial-branch=${BRANCH}`);
	yield* git(repo, "remote", "add", "origin", remote);
	yield* git(repo, "add", "--all");
	yield* git(repo, "commit", "--quiet", "--message", "Select the shared skills");
	yield* git(repo, "push", "--quiet", "--set-upstream", "origin", BRANCH);
	return remote;
});

export const pushedCommit = Effect.fn("SkillsWorkflow.pushedCommit")(function* (remote: string) {
	return {
		files: (yield* git(remote, "ls-tree", "-r", "--name-only", BRANCH)).trim().split("\n"),
		subject: (yield* git(remote, "log", "-1", "--format=%s", BRANCH)).trim(),
	};
});
