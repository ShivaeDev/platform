import { isAbsolute, relative } from "node:path";
import ts from "typescript";
import { inAdapters } from "#naming/unsafeFolders.ts";
import { INSTALLED, libraryDeclared, thenable, unwrapped } from "#rules/effect/libraryPromise.ts";

const NOTHING = ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void;

function adapterPath(root: string, declaration: ts.Node): string | undefined {
	const path = relative(root, declaration.getSourceFile().fileName);
	return path.startsWith("..") || isAbsolute(path) || path.includes(INSTALLED.slice(1)) || !inAdapters(path) ? undefined : path;
}

function returnedFrom(node: ts.CallExpression): ts.ArrowFunction | ts.FunctionExpression | undefined {
	const outer = unwrapped(node);
	if (ts.isArrowFunction(outer.parent) && outer.parent.body === outer) {
		return outer.parent;
	}
	const owner = ts.isReturnStatement(outer.parent) ? ts.findAncestor(outer.parent, ts.isFunctionLike) : undefined;
	return owner !== undefined && (ts.isArrowFunction(owner) || ts.isFunctionExpression(owner)) ? owner : undefined;
}

// A function the repository's adapters/ declares hands its Promise to the caller just as a library's does, unless the caller returns it straight to a library or adapter that asked for one through a callback type, such as Vitest's test function.
export function adapterPromise(program: ts.Program, workspace: ReadonlySet<string>, root: string) {
	const checker = program.getTypeChecker();
	function declaredIn(signature: ts.Signature): string | undefined {
		return signature.declaration === undefined ? undefined : adapterPath(root, signature.declaration);
	}
	// A ReactNode includes a Promise, so a return type counts only when every member it can hand back is one.
	function promised(type: ts.Type): boolean {
		const members = (type.isUnion() ? type.types : [type]).filter((member) => (member.flags & NOTHING) === 0);
		return members.length > 0 && members.every((member) => thenable(checker, member));
	}
	function requested(callback: ts.Expression): boolean {
		const contextual = checker.getContextualType(callback);
		if (contextual === undefined) {
			return false;
		}
		const expected = checker.getNonNullableType(contextual);
		return (expected.isUnion() ? expected.types : [expected])
			.flatMap((member) => member.getCallSignatures())
			.some(
				({ declaration }) =>
					declaration !== undefined && (libraryDeclared(program, workspace, declaration) || adapterPath(root, declaration) !== undefined),
			);
	}
	return {
		declares: (signature: ts.Signature) => declaredIn(signature) !== undefined,
		finding: (node: ts.CallExpression, signature: ts.Signature): string | undefined => {
			const path = declaredIn(signature);
			if (path === undefined || !promised(checker.getReturnTypeOfSignature(signature))) {
				return undefined;
			}
			const callback = returnedFrom(node);
			return callback !== undefined && requested(callback)
				? undefined
				: `Uses ${node.expression.getText()}(...), which ${path} declares returning a Promise. Return an Effect from the adapter (Effect.tryPromise with a typed failure, or Effect.promise for a defect) so callers yield* it.`;
		},
	};
}
