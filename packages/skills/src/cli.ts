#!/usr/bin/env node
import { Effect, Path } from "effect";
import { Command } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { checkSkills } from "#checkSkills.ts";
import { readInstalled } from "#installed.ts";
import { AGENTS_SKILLS, CLAUDE_SKILLS, MANIFEST, PACKAGE, SELECTION_FIELD } from "#layout.ts";
import { syncSkills } from "#syncSkills.ts";

const installed = Path.Path.use((path) => Effect.flatMap(path.fromFileUrl(new URL("..", import.meta.url)), readInstalled));

const sync = Command.make(
	"sync",
	{},
	Effect.fn("Skills.syncCommand")(function* () {
		const path = yield* Path.Path;
		yield* syncSkills(path.resolve(), yield* installed);
	}),
).pipe(
	Command.withDescription(
		`Copy the skills listed in package.json "${SELECTION_FIELD}" into ${AGENTS_SKILLS}, link them from ${CLAUDE_SKILLS}, and record them in ${MANIFEST}.`,
	),
);
const check = Command.make(
	"check",
	{},
	Effect.fn("Skills.checkCommand")(function* () {
		const path = yield* Path.Path;
		yield* checkSkills(path.resolve(), yield* installed);
	}),
).pipe(Command.withDescription(`Fail when the synced skills do not match the installed ${PACKAGE} and the selection in package.json.`));

defineScript(import.meta, {
	description: `Sync the shared agent skills of ${PACKAGE} into this repository.`,
	subcommands: [sync, check],
});
