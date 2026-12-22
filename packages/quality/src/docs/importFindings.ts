import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { documentedModule } from "#docs/documentedModule.ts";
import { exportsName } from "#docs/exportsName.ts";
import type { DocumentedImport } from "#docs/proseImports.ts";
import { packageNameOf } from "#imports/packageName.ts";
import type { WorkspacePackage } from "#imports/workspace.ts";
import type { Finding, RuleInputs } from "#rule.ts";

export interface ImportContext {
	readonly exports: ReadonlyMap<string, unknown>;
	readonly packages: ReadonlyMap<string, WorkspacePackage>;
	readonly readText: RuleInputs["readText"];
	readonly root: string;
}

function missingExport(specifier: string, path: string, name: string): string {
	return name === "default"
		? `"${specifier}" has no default export. Import a named export of ${path}, or the module whose default export you mean.`
		: `"${specifier}" does not export ${name}. Name an export of ${path}, or the module that exports ${name}.`;
}

const problem = Effect.fn("Docs.problem")(function* (context: ImportContext, { name, specifier }: DocumentedImport, owner: WorkspacePackage) {
	const path = yield* documentedModule(context.root, owner, context.exports.get(owner.name), specifier);
	if (path === undefined) {
		return `"${specifier}" names no module of ${owner.name}. Use the path of a module its package.json "exports" maps.`;
	}
	const text = name === undefined ? undefined : yield* context.readText(path);
	if (name === undefined || text === undefined) {
		return undefined;
	}
	const compiler = yield* Compiler;
	const [tree] = (yield* compiler.sourceTrees([{ path, text }])).values();
	return tree !== undefined && exportsName(tree, name) === false ? missingExport(specifier, path, name) : undefined;
});

export const importFindings = Effect.fn("Docs.importFindings")(function* (
	context: ImportContext,
	file: string,
	entries: readonly DocumentedImport[],
) {
	const found = new Map<string, Finding>();
	for (const entry of entries) {
		const { line, specifier } = entry;
		const owner = context.packages.get(packageNameOf(specifier));
		const message = owner === undefined ? undefined : yield* problem(context, entry, owner);
		if (message !== undefined) {
			found.set(`${line} ${message}`, { file, line, message, subject: specifier });
		}
	}
	return [...found.values()];
});
