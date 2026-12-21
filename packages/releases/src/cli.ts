#!/usr/bin/env node
import process from "node:process";
import { Console, Effect, Option } from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { applyRelease } from "#applyRelease.ts";
import { checkRepository } from "#check.ts";
import { collectMigrationNotes } from "#collectMigrationNotes.ts";
import { planRelease, summarizePlan } from "#planner.ts";
import { loadConfig } from "#workspace.ts";

const plan = Command.make(
	"plan",
	{ json: Flag.Boolean("json").pipe(Flag.withDefault(false)) },
	Effect.fn("Releases.planCommand")(function* ({ json }) {
		const root = process.cwd();
		const result = yield* planRelease(root);
		yield* Console.log(json ? JSON.stringify(result, null, 2) : summarizePlan(result));
	}),
);
const apply = Command.make(
	"apply",
	{},
	Effect.fn("Releases.applyCommand")(function* () {
		const root = process.cwd();
		const result = yield* applyRelease(root, yield* loadConfig(root));
		if (result.releases.length > 0) {
			yield* Console.log(yield* collectMigrationNotes(result));
		}
		yield* Console.log(summarizePlan(result));
	}),
);
const check = Command.make(
	"check",
	{ base: Argument.String("base-ref").pipe(Argument.optional) },
	Effect.fn("Releases.checkCommand")(function* ({ base }) {
		const root = process.cwd();
		yield* checkRepository(root, Option.getOrUndefined(base));
		yield* Console.log("Changesets and release notes are valid.");
	}),
);

defineScript(import.meta, { subcommands: [plan, apply, check] });
