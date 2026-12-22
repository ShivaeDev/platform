import type { Type } from "@typescript/native/sync";
import { declaredAt } from "#compiler/nodes.ts";
import { propertyOf } from "#compiler/symbols.ts";

// A registry or RPC client is the handle a plain function, which has no Effect environment, works through.
export function clientHandle(type: Type): boolean {
	return (
		propertyOf(type, "~effect/reactivity/AtomRegistry") !== undefined
		|| declaredAt(propertyOf(type, "mutation"), /\/effect\/(?:src|dist)\/reactivity\/AtomRpc\.(?:d\.)?ts$/iu)
	);
}
