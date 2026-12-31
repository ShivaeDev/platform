import { Codegen, Effect } from "effect";
import { isIdentifier, isObjectLiteralExpression, isStringLiteral } from "typescript/ast";
import { byText } from "#byText.ts";
import type { SourceTree } from "#compiler/sourceTrees.ts";
import { generatedFile } from "#generatedFile.ts";
import { importOf } from "#importOf.ts";
import { initializerOf, moduleCalls, propertyOf } from "#moduleCalls.ts";
import { ADMIN_CONTRACTS } from "#pages/adminArea.ts";
import { headerFor } from "#pages/copied.ts";
import { specifierFor } from "#specifiers.ts";

// What the browser calls a module by: `admin.spaces` is `api.adminSpaces`.
export function keyOf(name: string): string {
	return name.replaceAll(/[^A-Za-z0-9]+(?<next>[A-Za-z0-9])/gu, (_, next: string) => next.toUpperCase());
}

export const contractsFile = Effect.fnUntraced(function* (
	root: string,
	output: string,
	trees: readonly SourceTree[],
	outputs: ReadonlyMap<string, string>,
	hasAdmin: boolean,
) {
	const found = yield* Effect.forEach(
		trees.flatMap(({ file, tree }) => moduleCalls(tree).map((call) => ({ ...call, from: outputs.get(file) }))),
		Effect.fnUntraced(function* ({ definition, from, variable }) {
			const name = definition !== undefined && isObjectLiteralExpression(definition) ? initializerOf(propertyOf(definition, "name")) : undefined;
			const specifier = from === undefined ? undefined : yield* specifierFor(root, output, from);
			return name !== undefined && isStringLiteral(name) && specifier !== undefined && isIdentifier(variable.name)
				? [{ imported: importOf(specifier, variable.name.text), key: keyOf(name.text) }]
				: [];
		}),
	);
	const contracts = found.flat().sort((left, right) => byText(left.key, right.key));
	return generatedFile(
		headerFor("every contract of the app, by the name of its module"),
		[...(hasAdmin ? [ADMIN_CONTRACTS] : []), ...contracts.map(({ imported }) => imported)],
		(file) => {
			const all = file.declare("contracts", { exact: true });
			const lines = contracts.map(({ imported, key }) => Codegen.code`\t${key}: ${file.addImport(imported)},\n`);
			const ready = hasAdmin ? Codegen.code`\t...${file.addImport(ADMIN_CONTRACTS)},\n` : "";
			file.define(all, [Codegen.code`export const ${all} = {\n${ready}${lines}};`]);
		},
	);
});
