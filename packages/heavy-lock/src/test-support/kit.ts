import { chmodSync, mkdirSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { isolatedGit } from "@shivaedev/test-story/server/isolatedGit.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { HOLDER_ID_ENV } from "#holder.ts";
import { cli } from "#test/cli.ts";
import { commandVerbs, startCommand } from "#test/commands.ts";
import { createLock, lockDirectory, lockVerbs, readLock, seedHolder, writeLock } from "#test/lock.ts";
import { protocolVerbs, writeReference } from "#test/protocol.ts";

export const CLI_TIMEOUT_MS = 20_000;

export const lockStory = storyKit({
	clock: "test",
	create: () => createLock,
	inspect: (engine) => ({ env: engine.env, files: lockDirectory(engine.lock), lock: readLock(engine.lock) }),
	layer: NodeServices.layer,
	name: "heavy lock",
	stages: ["configuration", "holder", "command"],
	verbs: (engine, story) => ({
		cli: cli(engine, story.tell),
		...commandVerbs(engine, story.tell),
		lock: lockVerbs(engine, story.tell),
		protocol: protocolVerbs(engine, story.tell),
	}),
});

export function heldBy(name: string) {
	return lockStory.trait("holder", `${name} holds the lock, running pnpm ${name} in /repo`, (engine) => seedHolder(engine, name, "live"));
}

export function leftFromBeforeReboot(contents: "reused pid" | "cut short") {
	const described = contents === "reused pid" ? "its pid is now another process's" : "the power failure cut it short";
	return lockStory.trait("holder", `a lock is left from before a reboot and ${described}`, (engine) =>
		contents === "reused pid" ? seedHolder(engine, "build", "reused") : Effect.sync(() => writeLock(engine.lock, '{"id":"bui')),
	);
}

export function killedWhileReclaiming() {
	return lockStory.trait("holder", "build's process is dead, and so is the one that was taking over its lock", function* (engine) {
		yield* seedHolder(engine, "build", "exited");
		const gate = `${engine.lock}.reclaim`;
		mkdirSync(gate);
		utimesSync(gate, 0, 0);
	});
}

export function ci() {
	return lockStory.trait("configuration", "CI is set", (engine) => {
		engine.env.CI = "true";
	});
}

export function inheritsHolderIdOf(name: string) {
	return lockStory.trait("configuration", `${HOLDER_ID_ENV} passes on ${name}'s holder id`, (engine) => {
		engine.env[HOLDER_ID_ENV] = name;
		engine.names.set(name, name);
	});
}

export function noSettings() {
	return lockStory.trait("configuration", "only HOME is set and the program describes no command", (engine) => {
		Reflect.deleteProperty(engine.env, "HEAVY_PROCESS_LOCK");
		engine.env.HOME = engine.home;
		engine.omitsCommand = true;
	});
}

export function processArguments(...args: readonly string[]) {
	return lockStory.trait("configuration", `this process runs with the arguments ${args.join(" ")}`, () =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const original = process.argv;
				process.argv = [process.execPath, ...args];
				return original;
			}),
			(original) =>
				Effect.sync(() => {
					process.argv = original;
				}),
		),
	);
}

export function referenceLock() {
	return lockStory.trait("holder", "the lock holds the reference file, naming this live process", writeReference);
}

export function workingDirectory(cwd: string) {
	return lockStory.trait("configuration", `the CLI runs in ${cwd}`, (engine) => {
		engine.cliOptions.cwd = cwd;
	});
}

export function inRepository(branch: string) {
	return lockStory.trait("configuration", `the CLI runs in a Git repository on ${branch}`, (engine) =>
		Effect.gen(function* () {
			const cwd = join(engine.directory, "repository");
			mkdirSync(cwd);
			const git = yield* isolatedGit(cwd, ["init", "--quiet", "--initial-branch", branch]);
			if (git.exitCode !== 0) {
				return yield* Effect.die(new Error(`git init failed: ${git.stderr}`));
			}
			engine.cliOptions.cwd = cwd;
		}),
	);
}

const PS_FAILURES = {
	"missing": { described: "ps is not on the PATH", script: undefined },
	"rejects -p": {
		described: `ps rejects -p the way BusyBox ps does, printing "unrecognized option: p" and exiting 1`,
		script: `echo "ps: unrecognized option: p" >&2\nexit 1`,
	},
} satisfies Record<string, { readonly described: string; readonly script: string | undefined }>;

export function psFails(how: keyof typeof PS_FAILURES) {
	const { described, script } = PS_FAILURES[how];
	return lockStory.trait("configuration", described, (engine) => {
		const bin = join(engine.directory, "bin");
		mkdirSync(bin);
		if (script !== undefined) {
			writeFileSync(join(bin, "ps"), `#!/bin/sh\n${script}\n`);
			chmodSync(join(bin, "ps"), 0o755);
		}
		engine.env.PATH = bin;
	});
}

function started(name: string, expected: "running" | "waiting") {
	return function* (engine: Effect.Success<typeof createLock>) {
		const command = yield* startCommand(engine, name);
		if (command.state !== expected) {
			return yield* Effect.die(new Error(`${name} was meant to be ${expected} but is ${command.state}.`));
		}
	};
}

export function running(name: string) {
	return lockStory.trait("command", `${name} holds the lock and runs`, started(name, "running"));
}

export function waiting(name: string) {
	return lockStory.trait("command", `${name} waits for the lock`, started(name, "waiting"));
}
