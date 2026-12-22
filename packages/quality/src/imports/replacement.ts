import { isExportDeclaration, isImportDeclaration, isNamedExports, isNamedImports, type Node, type SourceFile as Tree } from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { importSites, lineOf } from "#imports/sites.ts";
import { isTestCode } from "#naming/testName.ts";
import type { Finding, RuleInputs } from "#rule.ts";

const BARREL = "@effect/platform-node";

function barrel(names: readonly string[]): string {
	const modules = names.map((name) => `\`import * as ${name} from "${BARREL}/${name}"\``);
	return `The ${BARREL} barrel loads optional integrations such as redis. Import module subpaths instead: ${modules.length > 0 ? modules.join("; ") : `\`import * as NodeServices from "${BARREL}/NodeServices"\` (choose the module you use)`}.`;
}

// The values a statement takes from the module by name; a namespace, a default or an import() names none.
function valueNames(statement: Node): readonly string[] {
	const clause = isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
	const bindings = isExportDeclaration(statement) ? statement.exportClause : clause;
	return bindings !== undefined && (isNamedImports(bindings) || isNamedExports(bindings))
		? bindings.elements.filter((element) => !element.isTypeOnly).map((element) => (element.propertyName ?? element.name).text)
		: [];
}

function barrelFindings(file: string, tree: Tree): readonly Finding[] {
	return importSites(tree)
		.filter(({ kind, specifier, type }) => kind === "import" && !type && specifier === BARREL)
		.map(({ node }) => ({ file, line: lineOf(tree, node), message: barrel(valueNames(node.parent)), subject: BARREL }));
}

export const replacementImports = Effect.fn("Imports.replacementImports")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(inputs.sources.filter((file) => !isTestCode(file.path) && file.text.includes(BARREL)));
	return [...trees].flatMap(([{ path }, tree]) => barrelFindings(path, tree));
});
