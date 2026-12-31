import {
	isExportAssignment,
	isIdentifier,
	isStringLiteral,
	isVariableStatement,
	type Node,
	type SourceFile,
	type VariableDeclaration,
} from "typescript/ast";
import { pageCall } from "#pages/call.ts";

// What to change about each page that no address leads to.
export function strayPages(source: SourceFile, names: ReadonlySet<string>, exported: ReadonlySet<VariableDeclaration>): readonly string[] {
	const variables = source.statements.flatMap((statement) => (isVariableStatement(statement) ? [...statement.declarationList.declarations] : []));
	const defaults = source.statements.flatMap((statement) => (isExportAssignment(statement) ? [statement.expression] : []));
	const placed = new Set<Node | undefined>([...variables.map(({ initializer }) => initializer), ...defaults]);
	const inside: string[] = [];
	function visit(node: Node) {
		const address = pageCall(node, names)?.arguments[0];
		if (address !== undefined && isIdentifier(address)) {
			inside.push(
				`page(${address.text}, …) gets its address from elsewhere; write export const … = page("/its/address", { … }) for each page and share the view`,
			);
		} else if (address !== undefined && isStringLiteral(address) && !placed.has(node)) {
			inside.push(
				`page("${address.text}", …) stands inside of something else, where no address leads to it; write export const … = page("${address.text}", { … }) and nothing around it`,
			);
		}
		node.forEachChild(visit);
	}
	visit(source);
	return [
		...variables
			.filter((variable) => pageCall(variable.initializer, names) !== undefined && !exported.has(variable))
			.map(({ name }) => name.getText(source))
			.map((name) => `${name} is a page that nothing exports, so no address leads to it; write \`export const ${name}\``),
		...defaults
			.filter((expression) => pageCall(expression, names) !== undefined)
			.map(() => "A page is exported as the default, and links go by its name; write `export const NotesPage = page(…)` with a name of its own"),
		...inside,
	];
}
