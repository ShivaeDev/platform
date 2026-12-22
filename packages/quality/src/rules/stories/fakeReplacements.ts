import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isPropertyAccessExpression,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import type { fakeReferences } from "#imports/fakeReferences.ts";
import { calledName } from "#rules/stories/calledName.ts";
import { fakeImplementation } from "#rules/stories/fakeImplementation.ts";

const REPLACEMENT = /^mock(?:Implementation|ReturnValue|ResolvedValue|RejectedValue)(?:Once)?$/u;

const SERVICES = new Set(["Layer.succeed", "Layer.sync", "Layer.effect", "Layer.mock", "Effect.provideService", "Effect.provideServiceEffect"]);

export function fakeReplacements(source: SourceFile, references: ReturnType<typeof fakeReferences>): readonly Expression[] {
	const replaced: Expression[] = [];
	function service(node: CallExpression): Expression | undefined {
		const construction = isCallExpression(node.expression) ? node.expression : node;
		if (!SERVICES.has(calledName(construction) ?? "")) {
			return undefined;
		}
		const [target, value] = [...construction.arguments, ...(construction === node ? [] : node.arguments)].slice(-2);
		return target !== undefined && value !== undefined && references.concreteService(target) && fakeImplementation(value, references)
			? target
			: undefined;
	}
	function replacementSpy({ expression }: CallExpression): Expression | undefined {
		if (!(isPropertyAccessExpression(expression) && REPLACEMENT.test(expression.name.text))) {
			return undefined;
		}
		const spy = references.initializer(expression.expression) ?? expression.expression;
		return isCallExpression(spy) && calledName(spy) === "vi.spyOn" ? spy.arguments[0] : undefined;
	}
	function visit(node: Node): void {
		if (isCallExpression(node)) {
			for (const target of [service(node), replacementSpy(node)]) {
				if (target !== undefined) {
					replaced.push(target);
				}
			}
		}
		node.forEachChild(visit);
	}

	visit(source);
	return replaced;
}
