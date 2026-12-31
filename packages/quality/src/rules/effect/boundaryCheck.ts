import { Effect } from "effect";
import { type CallExpression, isCallExpression, isIdentifier, isParameterDeclaration, type Node, type ParameterDeclaration } from "typescript/ast";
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

// What an inferred parameter or a method is in a test takes the types of the whole story, and working those out took most of a full lint.
function typedParameter(path: string, node: Node): node is ParameterDeclaration {
	return isParameterDeclaration(node) && (node.type !== undefined || !TEST.test(path));
}

function followed(path: string, node: Node): node is CallExpression {
	return isCallExpression(node) && (isIdentifier(node.expression) || !TEST.test(path));
}

// The syntax half reads each module on its own; this check adds what a helper imported from another module, a parameter's type and a library's return type tell.
export const boundaryCheck = Effect.fn("Boundary.boundaryCheck")(function* (inputs: RuleInputs) {
	const { checks, workspace } = yield* boundaryScope(inputs);
	return {
		checks,
		findings: (files: readonly ProgramFile[], compiled: PackageProgram): readonly Finding[] => {
			const { checker } = compiled;
			const { imported, local } = boundaryNames(checker, workspace);
			const parameter = promiseParameter(checker);
			askTypes(
				compiled,
				files.flatMap(({ path, tree }) => nodesWhere(tree, (node) => typedParameter(path, node))),
			);
			const promised = promiseCall(
				compiled,
				workspace,
				inputs.root,
				files.flatMap(({ path, tree }) => (TEST.test(path) ? [] : [tree])),
			);
			askSymbols(
				compiled,
				files.flatMap(({ path, tree }) =>
					nodesWhere(tree, (node): node is CallExpression => followed(path, node)).map(({ expression }) => calledNode(expression)),
				),
			);
			return files.flatMap((file) => {
				function typed(node: Node): string | undefined {
					const helper = followed(file.path, node) ? imported(node) : undefined;
					const name = helper ?? (typedParameter(file.path, node) ? parameter(node) : undefined);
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
