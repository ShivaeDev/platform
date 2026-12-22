import {
	type CallExpression,
	type Expression,
	isCallExpression,
	isElementAccessExpression,
	isIdentifier,
	isPropertyAccessExpression,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import { fakeApi, type fakeReferences } from "#imports/fakeReferences.ts";
import { fakeImplementation } from "#rules/stories/fakeImplementation.ts";
import { memberName, unwrapped } from "#ts7/rules/stories/syntax.ts";

const REPLACEMENTS = new Set([
	"mockImplementation",
	"mockImplementationOnce",
	"mockReturnValue",
	"mockReturnValueOnce",
	"mockResolvedValue",
	"mockResolvedValueOnce",
	"mockRejectedValue",
	"mockRejectedValueOnce",
	"mockReturnThis",
	"withImplementation",
]);

const SERVICES = new Set(["Layer.succeed", "Layer.sync", "Layer.effect", "Layer.mock", "Effect.provideService", "Effect.provideServiceEffect"]);

export function fakeReplacements(source: SourceFile, references: ReturnType<typeof fakeReferences>): readonly Expression[] {
	const replaced: Expression[] = [];
	function spy(expression: Expression, seen = new Set<Node>()): CallExpression | undefined {
		const node = unwrapped(expression);
		if (seen.has(node)) {
			return undefined;
		}
		seen.add(node);
		if (isCallExpression(node)) {
			if (fakeApi(references.reference(node.expression)) === "vi.spyOn") {
				return node;
			}
			return isPropertyAccessExpression(node.expression) ? spy(node.expression.expression, seen) : undefined;
		}
		if (isIdentifier(node)) {
			const declaration = references.initializer(node);
			return declaration === undefined ? undefined : spy(declaration, seen);
		}
		return undefined;
	}
	function service(node: CallExpression): Expression | undefined {
		const curried = isCallExpression(node.expression) ? node.expression : undefined;
		const construction = curried ?? node;
		const api = fakeApi(references.reference(construction.expression));
		if (api === undefined || !SERVICES.has(api)) {
			return undefined;
		}
		const index = api.startsWith("Effect.") && construction.arguments.length === 3 ? 1 : 0;
		const argument = construction.arguments[index];
		const value = curried === undefined ? node.arguments[index + 1] : node.arguments[0];
		return argument !== undefined && value !== undefined && references.concreteService(argument) && fakeImplementation(value, references)
			? argument
			: undefined;
	}
	function replacementSpy(node: CallExpression): Expression | undefined {
		return REPLACEMENTS.has(memberName(node.expression) ?? "")
			&& (isPropertyAccessExpression(node.expression) || isElementAccessExpression(node.expression))
			? spy(node.expression.expression)?.arguments[0]
			: undefined;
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
