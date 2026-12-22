import type { Type } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { propertyOf } from "#compiler/symbols.ts";

// A registry or RPC client is the handle a plain function, which has no Effect environment, works through.
export function clientHandle(type: Type): boolean {
	return (
		propertyOf(type, "~effect/reactivity/AtomRegistry") !== undefined
		|| declarationsOf(propertyOf(type, "mutation")).some((declaration) =>
			/\/effect\/(?:src|dist)\/reactivity\/AtomRpc\.(?:d\.)?ts$/u.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")),
		)
	);
}
