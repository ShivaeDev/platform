import { type Expression, isCallExpression, isVariableDeclaration, type Node } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { symbolAt, targetAt } from "#compiler/symbols.ts";
import { isTestCode } from "#naming/testName.ts";
import { calledName } from "#rules/stories/calledName.ts";
import { unwrapped } from "#rules/stories/syntax.ts";

export function fakeReferences(checker: Checker, owned: ReadonlySet<string>) {
	function initializer(node: Node): Expression | undefined {
		const [declared] = declarationsOf(targetAt(checker, node));
		return declared !== undefined && isVariableDeclaration(declared) ? declared.initializer : undefined;
	}
	function concreteService(node: Expression): boolean {
		const value = initializer(node);
		return value !== undefined && isCallExpression(value) && calledName(value) === "defineService";
	}
	function owner(expression: Expression, importedTests = false): string | undefined {
		const node = unwrapped(expression);
		const symbol = targetAt(checker, node);
		const path = declarationsOf(symbol)[0]?.getSourceFile().fileName.slice(1);
		const imported = symbol !== symbolAt(checker, node);
		return path !== undefined && owned.has(path) && (!isTestCode(path) || (importedTests && imported)) ? path : undefined;
	}
	return { concreteService, initializer, owner };
}
