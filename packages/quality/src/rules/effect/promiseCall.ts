import ts from "typescript";
import { adapterPromise } from "#rules/effect/adapterPromise.ts";
import { boundaryGuidance } from "#rules/effect/boundaryFindings.ts";
import { libraryDeclared, thenable, unwrapped } from "#rules/effect/libraryPromise.ts";
import { bridgedLibraryCall } from "#rules/effect/promiseBridge.ts";

function awaitedOrThen(node: ts.CallExpression): boolean {
	const outer = unwrapped(node);
	const parent = outer.parent;
	if (ts.isAwaitExpression(parent)) {
		return true;
	}
	return ts.isPropertyAccessExpression(parent) && parent.name.text === "then" && ts.isCallExpression(parent.parent);
}

function thenCall(node: ts.CallExpression): boolean {
	return ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "then";
}

function calleeSignatures(checker: ts.TypeChecker, callee: ts.Expression): readonly ts.Signature[] {
	const type = checker.getNonNullableType(checker.getTypeAtLocation(callee));
	return (type.isUnion() ? type.types : [type]).flatMap((member) => member.getCallSignatures());
}

// The syntax half already reports a Promise that is awaited, chained with then or bridged from an imported library, so those calls give no second finding. Only a callee with a library or adapters/ signature is resolved, which keeps Effect and workspace calls cheap, and a global is the host's API whichever declarations describe it.
export function promiseCall(program: ts.Program, workspace: ReadonlySet<string>, root: string) {
	const checker = program.getTypeChecker();
	const bridged = bridgedLibraryCall(checker, workspace);
	const adapter = adapterPromise(program, workspace, root);
	function library(candidate: ts.Signature): boolean {
		return candidate.declaration !== undefined && libraryDeclared(program, workspace, candidate.declaration);
	}
	return (node: ts.Node): string | undefined => {
		if (
			!ts.isCallExpression(node)
			|| node.expression.kind === ts.SyntaxKind.ImportKeyword
			|| thenCall(node)
			|| awaitedOrThen(node)
			|| bridged(node)
		) {
			return undefined;
		}
		if (!calleeSignatures(checker, node.expression).some((candidate) => library(candidate) || adapter.declares(candidate))) {
			return undefined;
		}
		const signature = checker.getResolvedSignature(node);
		if (signature === undefined) {
			return undefined;
		}
		if (library(signature)) {
			return thenable(checker, checker.getReturnTypeOfSignature(signature))
				? boundaryGuidance(`${node.expression.getText()}(...), a library call that returns a Promise`)
				: undefined;
		}
		return adapter.finding(node, signature);
	};
}
