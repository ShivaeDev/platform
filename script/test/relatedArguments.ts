import { Console, Effect } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { changedFiles } from "#test/adapters/changedFiles.ts";
import { relatedTests } from "#test/relatedTests.ts";

const CHANGED = /^--changed(?:=(?<since>.+))?$/u;

// Vitest's own `--changed` transforms every test file and all that it imports before it runs one, so this names the test files instead.
// Undefined when no test can notice the change.
export const relatedArguments = Effect.fn("RelatedTests.relatedArguments")(function* (root: string, args: readonly string[]) {
	const change = args.map((arg) => CHANGED.exec(arg)).find((match) => match !== null);
	if (change === undefined) {
		return [...args];
	}
	const since = change.groups?.since;
	const changed = yield* changedFiles(root, since);
	const { all, tests, untested } = yield* relatedTests(root, changed);
	const rest = [...args.filter((arg) => !CHANGED.test(arg)), `--coverage.changed=${since ?? true}`];
	if (all !== undefined) {
		yield* Console.log(`Every test runs: ${all}.`);
		return rest;
	}
	yield* Console.log(`${tests.length} test files are related to ${changed.length} changed files.`);
	if (untested.length > 0) {
		yield* Console.log(`No test imports or reads:\n${untested.map((file) => `  ${file}`).join("\n")}`);
	}
	return tests.length === 0 ? undefined : [...rest, "--passWithNoTests", ...tests];
}, Effect.provide(Compiler.layer));
