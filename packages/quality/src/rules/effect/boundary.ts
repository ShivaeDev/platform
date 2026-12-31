import { Effect } from "effect";
import { readModules } from "#compiler/readModules.ts";
import { defineRule, type RuleInputs } from "#rule.ts";
import { boundaryFindings } from "#rules/effect/boundaryFindings.ts";
import { boundaryScope } from "#rules/effect/boundaryScope.ts";
import { packageFindings } from "#rules/packageFindings.ts";
import { unsafeFindings } from "#rules/unsafeFindings.ts";

// Every finding needs one of these words in the file, and asking the compiler for a file's names costs far more than reading its text.
const WORDS =
	/\b(?:async|await|JSON|BigInt|ManagedRuntime|then|throw|try)\b|[Pp]romise\b|Sync\b|URI|\brun(?:Callback|Fork|Main|Promise|Sync)|makeRunMain|Fiber(?:Set|Map|Handle)/u;

const syntaxHalf = Effect.fn("Boundary.syntaxHalf")(function* (inputs: RuleInputs) {
	const { checks, workspace } = yield* boundaryScope(inputs);
	return yield* readModules(
		inputs.sources.filter((file) => WORDS.test(file.text) && checks(file)),
		(files, { checker }) => boundaryFindings(files, checker, workspace),
	);
});

export const effectBoundary = defineRule({
	check: (inputs) => Effect.map(syntaxHalf(inputs), unsafeFindings),
	deepHalf: {
		check: (inputs) => Effect.map(packageFindings(inputs, "effect/boundary"), unsafeFindings),
		name: "typed half",
	},
	description:
		"Use Effect and tagged errors instead of Promises, synchronous Node IO, throwing helpers and Effect runners. Move what a library forces into a module under adapters/ that returns an Effect.\n\nThe rule reports Promise syntax and, outside tests, Promise-typed parameters, Effect.promise or Effect.tryPromise bridges to an imported outside library, library calls and calls to adapters/ functions that return a Promise (in the typed half, outside tests; a call returned to a library or adapter callback that asks for a Promise is accepted), synchronous Node IO, throwing helper calls or Effect.sync with throwing APIs. Runners (Effect.run*, ManagedRuntime.make, Runtime.makeRunMain, the FiberSet, FiberMap and FiberHandle runtimes and runMain) belong at entry points (including main.tsx and entry.tsx, a top-level runMain or defineScript and the import.meta.main and import.meta.url === process.argv[1] guards), tool configs and tests; a runMain inside a function or an export is reported. Within Effect code, adapters/ and test-support/ folders and tool configs directly in a package's folder, which their tool loads from that fixed path, are exempt; calls to throwing helpers defined in adapters/ or test-support/ and those that Effect.try runs are accepted. A folder that is deliberately not Effect code, such as a game engine, is listed in nonEffectFolders in quality.config.ts. No config exceptions or inline suppressions.",
	id: "effect/boundary",
	registrable: false,
});
