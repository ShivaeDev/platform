import {
	type CallExpression,
	isAwaitExpression,
	isCallExpression,
	isPropertyAccessExpression,
	type Node,
	SyntaxKind,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import type { Signature, Type } from "@typescript/native/sync";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { askSignatures, askTypes, signatureAt, typeAt } from "#compiler/symbols.ts";
import { adapterPromise } from "#rules/effect/adapterPromise.ts";
import { boundaryGuidance } from "#rules/effect/boundaryFindings.ts";
import { libraryDeclared, thenable, unwrapped } from "#rules/effect/libraryPromise.ts";
import { bridgedLibraryCall } from "#rules/effect/promiseBridge.ts";
import { nodesWhere } from "#ts7/rules/stories/syntax.ts";

function awaitedOrThen(node: CallExpression): boolean {
	const outer = unwrapped(node);
	const parent = outer.parent;
	if (isAwaitExpression(parent)) {
		return true;
	}
	return isPropertyAccessExpression(parent) && parent.name.text === "then" && isCallExpression(parent.parent);
}

function thenCall(node: CallExpression): boolean {
	return isPropertyAccessExpression(node.expression) && node.expression.name.text === "then";
}

function members(type: Type): readonly Type[] {
	return type.isUnionType() ? type.getTypes() : [type];
}

// The syntax half already reports a Promise that is awaited, chained with then or bridged from an imported library, so those calls give no second finding. Only a callee with a library or adapters/ signature is resolved, which keeps Effect and workspace calls cheap, and a global is the host's API whichever declarations describe it.
export function promiseCalls(compiled: PackageProgram, workspace: ReadonlySet<string>, root: string, trees: readonly Tree[]) {
	const { api, checker, program } = compiled;
	const bridged = bridgedLibraryCall(checker, workspace);
	const library = libraryDeclared(program, workspace);
	const adapter = adapterPromise(checker, library, root);
	function libraryCall({ declaration }: Signature): boolean {
		return declaration !== undefined && library(declaration);
	}
	const calls = trees
		.flatMap((tree) => nodesWhere(tree, isCallExpression))
		.filter((call) => call.expression.kind !== SyntaxKind.ImportKeyword && !thenCall(call) && !awaitedOrThen(call));
	askTypes(
		compiled,
		calls.map((call) => call.expression),
	);
	const callees = new Set(calls.flatMap((call) => members(typeAt(checker, call.expression))));
	api.batch(...[...callees].map((type) => type.getCallSignatures.gen()));
	const outside = new Set(
		[...callees].filter((type) => type.getCallSignatures().some((signature) => libraryCall(signature) || adapter.declares(signature))),
	);
	const suspects = new Set(calls.filter((call) => members(typeAt(checker, call.expression)).some((type) => outside.has(type)) && !bridged(call)));
	askSignatures(compiled, [...suspects]);
	return (node: Node): string | undefined => {
		const signature = isCallExpression(node) && suspects.has(node) ? signatureAt(checker, node) : undefined;
		if (signature === undefined || !isCallExpression(node)) {
			return undefined;
		}
		if (libraryCall(signature)) {
			return thenable(checker, signature.getReturnType())
				? boundaryGuidance(`${node.expression.getText()}(...), a library call that returns a Promise`)
				: undefined;
		}
		return adapter.finding(node, signature);
	};
}
