import { isParameterDeclaration, type Node } from "@typescript/native/ast";
import { Effect } from "effect";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { askTypes } from "#compiler/symbols.ts";
import type { Finding, RuleInputs } from "#rule.ts";
import { boundaryGuidance, boundaryNames } from "#rules/effect/boundaryFindings.ts";
import { boundaryScope } from "#rules/effect/boundaryScope.ts";
import { boundaryEntryPoint } from "#rules/effect/entryModule.ts";
import { promiseCalls } from "#rules/effect/promiseCall.ts";
import { promiseParameter } from "#rules/effect/promiseParameter.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

const TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;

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
				files.flatMap(({ tree }) => nodesWhere(tree, isParameterDeclaration)),
			);
			const promised = promiseCalls(
				compiled,
				workspace,
				inputs.root,
				files.flatMap(({ path, tree }) => (TEST.test(path) ? [] : [tree])),
			);
			return files.flatMap((file) => {
				const entryPoint = boundaryEntryPoint(file, checker);
				function typed(node: Node): string | undefined {
					const name = local(node, entryPoint) === undefined ? (imported(node) ?? parameter(node)) : undefined;
					return name === undefined ? promised(node) : boundaryGuidance(name);
				}
				return nodesWhere(file.tree, () => true).flatMap((node) => {
					const message = typed(node);
					return message === undefined ? [] : [findingAt(file, node, message)];
				});
			});
		},
	};
});
