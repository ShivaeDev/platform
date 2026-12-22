import type { CallLikeExpression, Node } from "@typescript/native/ast";
import { type API, type Checker, type Signature, SymbolFlags, type Type, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";

interface Answers {
	readonly api: API;
	readonly signatures: Map<CallLikeExpression, Signature | undefined>;
	readonly symbols: Map<Node, TypeScriptSymbol | undefined>;
	readonly targets: Map<TypeScriptSymbol, TypeScriptSymbol>;
	readonly types: Map<TypeScriptSymbol, Type>;
}

const answered = new WeakMap<Checker, Answers>();

export function remembers(api: API, checker: Checker): Checker {
	answered.set(checker, { api, signatures: new Map(), symbols: new Map(), targets: new Map(), types: new Map() });
	return checker;
}

function answers(checker: Checker): Answers {
	const known = answered.get(checker);
	if (known === undefined) {
		throw new Error("The checker comes from Compiler.packageProgram, which remembers its answers.");
	}
	return known;
}

function ask<TKey, TValue>(
	known: Map<TKey, TValue | undefined>,
	keys: readonly TKey[],
	request: (missing: readonly TKey[]) => readonly TValue[],
): void {
	const missing = [...new Set(keys)].filter((key) => !known.has(key));
	if (missing.length > 0) {
		const values = request(missing);
		for (const [index, key] of missing.entries()) {
			known.set(key, values[index]);
		}
	}
}

// Every question waits for the compiler's process, so a rule that knows its questions asks them together before it walks.
export function askSymbols(checker: Checker, nodes: readonly Node[]): void {
	const { api, symbols, targets } = answers(checker);
	ask(symbols, nodes, (missing) => checker.getSymbolAtLocation(missing));
	const aliases = nodes.flatMap((node) => symbols.get(node) ?? []).filter((symbol) => symbol.flags & SymbolFlags.Alias);
	ask(targets, aliases, (missing) => api.batch(...missing.map((symbol) => checker.getAliasedSymbol.gen(symbol))));
}

export function symbolAt(checker: Checker, node: Node): TypeScriptSymbol | undefined {
	const { symbols } = answers(checker);
	ask(symbols, [node], ([one]) => [one === undefined ? undefined : checker.getSymbolAtLocation(one)]);
	return symbols.get(node);
}

export function targetOf(checker: Checker, symbol: TypeScriptSymbol): TypeScriptSymbol {
	if (!(symbol.flags & SymbolFlags.Alias)) {
		return symbol;
	}
	const { targets } = answers(checker);
	const target = targets.get(symbol) ?? checker.getAliasedSymbol(symbol);
	targets.set(symbol, target);
	return target;
}

export function askSignatures(checker: Checker, calls: readonly CallLikeExpression[]): void {
	const { api, signatures } = answers(checker);
	ask(signatures, calls, (missing) => api.batch(...missing.map((call) => checker.getResolvedSignature.gen(call))));
}

export function signatureAt(checker: Checker, call: CallLikeExpression): Signature | undefined {
	const { signatures } = answers(checker);
	if (!signatures.has(call)) {
		signatures.set(call, checker.getResolvedSignature(call));
	}
	return signatures.get(call);
}

export function typesOf(checker: Checker, symbols: readonly TypeScriptSymbol[]): readonly Type[] {
	const { types } = answers(checker);
	ask(types, symbols, (missing) => checker.getTypeOfSymbol(missing));
	return symbols.flatMap((symbol) => types.get(symbol) ?? []);
}

export function typeOf(checker: Checker, symbol: TypeScriptSymbol): Type {
	const { types } = answers(checker);
	const type = types.get(symbol) ?? checker.getTypeOfSymbol(symbol);
	types.set(symbol, type);
	return type;
}

const properties = new WeakMap<Type, Map<string, TypeScriptSymbol | undefined>>();

export function propertyOf(type: Type, name: string): TypeScriptSymbol | undefined {
	const known = properties.get(type) ?? new Map<string, TypeScriptSymbol | undefined>();
	properties.set(type, known);
	if (!known.has(name)) {
		known.set(name, type.getProperty(name));
	}
	return known.get(name);
}
