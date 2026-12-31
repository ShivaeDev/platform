import { Effect } from "effect";
import { type CallExpression, isCallExpression, isIdentifier, isParameterDeclaration, type Node } from "typescript/ast";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { askSymbols, askTypes } from "#compiler/symbols.ts";
import type { Finding, RuleInputs } from "#rule.ts";
import { boundaryGuidance, boundaryNames } from "#rules/effect/boundaryFindings.ts";
import { boundaryScope } from "#rules/effect/boundaryScope.ts";
import { boundaryEntryPoint } from "#rules/effect/entryModule.ts";
import { calledNode } from "#rules/effect/functionBody.ts";
import { promiseCall } from "#rules/effect/promiseCall.ts";
import { promiseParameter } from "#rules/effect/promiseParameter.ts";
import { nodesWhere } from "#rules/stories/syntax.ts";

const TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;

// What a test calls a method on often takes the types of its whole story, so there only a helper called by its own name is followed.
function followed(path: string, node: Node): node is CallExpression {
	return isCallExpression(node) && (isIdentifier(node.expression) || !TEST.test(path));
}

// The syntax half reads each module on its own; this check adds what a helper imported from another module tells and, outside tests, a parameter's type and a library's return type.
export const boundaryCheck = Effect.fn("Boundary.boundaryCheck")(function* (inputs: RuleInputs) {
	const { checks, workspace } = yield* boundaryScope(inputs);
	return {
		checks,
		findings: (files: readonly ProgramFile[], compiled: PackageProgram): readonly Finding[] => {
			const { checker } = compiled;
			const { imported, local } = boundaryNames(checker, workspace);
			const parameter = promiseParameter(checker);
			const production = files.flatMap(({ path, tree }) => (TEST.test(path) ? [] : [tree]));
			askTypes(
				compiled,
				production.flatMap((tree) => nodesWhere(tree, isParameterDeclaration)),
			);
			const promised = promiseCall(compiled, workspace, inputs.root, production);
			askSymbols(
				compiled,
				files.flatMap(({ path, tree }) =>
					nodesWhere(tree, (node): node is CallExpression => followed(path, node)).map(({ expression }) => calledNode(expression)),
				),
			);
			return files.flatMap((file) => {
				function typed(node: Node): string | undefined {
					const helper = followed(file.path, node) ? imported(node) : undefined;
					const name = helper ?? (TEST.test(file.path) ? undefined : parameter(node));
					return name === undefined || local(node, boundaryEntryPoint(file, checker)) !== undefined ? promised(node) : boundaryGuidance(name);
				}
				return nodesWhere(file.tree, () => true).flatMap((node) => {
					const message = typed(node);
					return message === undefined ? [] : [findingAt(file, node, message)];
				});
			});
		},
	};
});
