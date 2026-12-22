import { isAbsolute, relative } from "node:path";
import {
	type ArrowFunction,
	type CallExpression,
	type Expression,
	type FunctionExpression,
	findAncestor,
	isArrowFunction,
	isFunctionExpression,
	isReturnStatement,
} from "@typescript/native/ast";
import { type Checker, type NodeHandle, type Signature, type Type, TypeFlags } from "@typescript/native/sync";
import { isFunctionLike } from "#compiler/nodes.ts";
import { inAdapters } from "#naming/unsafeFolders.ts";
import { INSTALLED, thenable, unwrapped } from "#rules/effect/libraryPromise.ts";

const NOTHING = TypeFlags.Undefined | TypeFlags.Null | TypeFlags.Void;

function adapterPath(root: string, handle: NodeHandle): string | undefined {
	const file = inAdapters(handle.path) && !handle.path.includes(INSTALLED) ? handle.resolve()?.getSourceFile() : undefined;
	const path = file === undefined ? ".." : relative(root, file.fileName);
	return path.startsWith("..") || isAbsolute(path) || !inAdapters(path) ? undefined : path;
}

function returnedFrom(node: CallExpression): ArrowFunction | FunctionExpression | undefined {
	const outer = unwrapped(node);
	if (isArrowFunction(outer.parent) && outer.parent.body === outer) {
		return outer.parent;
	}
	const owner = isReturnStatement(outer.parent) ? findAncestor(outer.parent, isFunctionLike) : undefined;
	return owner !== undefined && (isArrowFunction(owner) || isFunctionExpression(owner)) ? owner : undefined;
}

// A function the repository's adapters/ declares hands its Promise to the caller just as a library's does, unless the caller returns it straight to a library or adapter that asked for one through a callback type, such as Vitest's test function.
export function adapterPromise(checker: Checker, library: (declaration: NodeHandle) => boolean, root: string) {
	function declaredIn({ declaration }: Signature): string | undefined {
		return declaration === undefined ? undefined : adapterPath(root, declaration);
	}
	// A ReactNode includes a Promise, so a return type counts only when every member it can hand back is one.
	function promised(type: Type): boolean {
		const members = (type.isUnionType() ? type.getTypes() : [type]).filter((member) => (member.flags & NOTHING) === 0);
		return members.length > 0 && members.every((member) => thenable(checker, member));
	}
	function requested(callback: Expression): boolean {
		const contextual = checker.getContextualType(callback);
		return (contextual?.isUnionType() ? contextual.getTypes() : [contextual])
			.flatMap((member) => member?.getCallSignatures() ?? [])
			.some(({ declaration }) => declaration !== undefined && (library(declaration) || adapterPath(root, declaration) !== undefined));
	}
	return {
		declares: (signature: Signature) => declaredIn(signature) !== undefined,
		finding: (node: CallExpression, signature: Signature): string | undefined => {
			const path = declaredIn(signature);
			if (path === undefined || !promised(signature.getReturnType())) {
				return undefined;
			}
			const callback = returnedFrom(node);
			return callback !== undefined && requested(callback)
				? undefined
				: `Uses ${node.expression.getText()}(...), which ${path} declares returning a Promise. Return an Effect from the adapter (Effect.tryPromise with a typed failure, or Effect.promise for a defect) so callers yield* it.`;
		},
	};
}
