import { Effect, Order, Path } from "effect";
import type { SourceTree } from "#compiler/sourceTrees.ts";
import { definedModulesIn } from "#definedModulesIn.ts";
import { emitList } from "#emitList.ts";
import { importOf } from "#importOf.ts";
import { manifestsOf } from "#packageScope.ts";
import type { Project } from "#project.ts";
import { type FileRegistrations, mayRegister, registrationsIn } from "#registrations.ts";
import { specifierFor } from "#specifiers.ts";

function inPathOrder(found: readonly FileRegistrations[]) {
	return [...found]
		.sort((left, right) => Order.String(left.file, right.file))
		.flatMap(({ file, registrations }) => registrations.map((name) => ({ file, name })));
}

// What the server serves. Written from syntax alone, so it needs no program. A project with nothing to list gets the list only when its
// sources import it, so a library that serves nothing carries none.
export const moduleList = Effect.fn("Build.moduleList")(function* ({ generated, root }: Project, trees: readonly SourceTree[]) {
	const path = yield* Path.Path;
	const output = path.join(generated, "server", "modules.ts");
	const candidates = trees.filter(({ file }) => mayRegister(path.relative(root, file)));
	function foundBy(find: typeof registrationsIn | typeof definedModulesIn) {
		return candidates
			.map(({ file, tree }): FileRegistrations => ({ file, ...find(path.relative(root, file), tree) }))
			.filter((file) => file.registrations.length + file.refusals.length > 0);
	}
	const found = foundBy(registrationsIn);
	const defined = foundBy(definedModulesIn);
	const refusals = found.flatMap(({ file, refusals: refused }) => refused.map((refusal) => `${path.relative(root, file)}: ${refusal}`));
	const manifests = yield* manifestsOf([...found, ...defined].map(({ file }) => file));
	const isWanted = found.length > 0 || candidates.some(({ text }) => text.includes("generated/server/modules"));
	if (refusals.length > 0 || !isWanted) {
		return { manifests, refusals, written: [] };
	}
	function imported(files: readonly FileRegistrations[]) {
		return Effect.forEach(inPathOrder(files), ({ file, name }) =>
			Effect.map(specifierFor(root, output, file), (specifier) => importOf(specifier ?? file, name)),
		);
	}
	const [items, modules] = [yield* imported(found), yield* imported(defined)];
	return { manifests, refusals, written: [{ content: emitList({ items, modules }), output }] };
});
