import type { Node } from "@typescript/native/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { targetOf } from "#compiler/symbols.ts";

export interface Trace<TOrigin> {
	readonly node: (node: Node) => TOrigin | undefined;
	readonly symbol: (symbol: TypeScriptSymbol | undefined) => TOrigin | undefined;
}

// Follows a name to where it comes from: `read` says what one node means and asks the trace about the nodes and symbols it stands on. A name that leads back to itself comes from nowhere.
export function trace<TOrigin>(checker: Checker, read: (node: Node, from: Trace<TOrigin>) => TOrigin | undefined): Trace<TOrigin> {
	const known = new Map<Node, TOrigin | undefined>();
	const from: Trace<TOrigin> = {
		node: (node) => {
			if (!known.has(node)) {
				known.set(node, undefined);
				known.set(node, read(node, from));
			}
			return known.get(node);
		},
		symbol: (symbol) => {
			if (symbol === undefined) {
				return undefined;
			}
			const direct = declarationsOf(symbol)
				.map(from.node)
				.find((origin) => origin !== undefined);
			const target = direct === undefined ? targetOf(checker, symbol) : symbol;
			return target === symbol ? direct : from.symbol(target);
		},
	};
	return from;
}
