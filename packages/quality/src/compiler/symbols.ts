import { type CallLikeExpression, isShorthandPropertyAssignment, type Node } from "@typescript/native/ast";
import { type API, type Checker, type Signature, SymbolFlags, type Type, TypeFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";

interface Asked {
	readonly api: API;
	readonly checker: Checker;
}

interface Answers {
	readonly located: Map<Node, Type>;
	readonly signatures: Map<CallLikeExpression, Signature | undefined>;
	readonly symbols: Map<Node, TypeScriptSymbol | undefined>;
	readonly targets: Map<TypeScriptSymbol, TypeScriptSymbol>;
	readonly types: Map<TypeScriptSymbol, Type>;
}

const answered = new WeakMap<Checker, Answers>();

function answers(checker: Checker): Answers {
	const known = answered.get(checker) ?? { located: new Map(), signatures: new Map(), symbols: new Map(), targets: new Map(), types: new Map() };
	answered.set(checker, known);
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

const TOGETHER = 20_000;

// Every question waits for the compiler's process, so a rule that knows its questions asks them together before it walks, in groups because each request holds its whole answer in memory.
export function askSymbols({ api, checker }: Asked, nodes: readonly Node[]): void {
	const { symbols, targets } = answers(checker);
	for (let start = 0; start < nodes.length; start += TOGETHER) {
		ask(symbols, nodes.slice(start, start + TOGETHER), (missing) => checker.getSymbolAtLocation(missing));
	}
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

export function valueAt(checker: Checker, node: Node): TypeScriptSymbol | undefined {
	return isShorthandPropertyAssignment(node.parent) ? checker.getShorthandAssignmentValueSymbol(node.parent) : symbolAt(checker, node);
}

export function targetAt(checker: Checker, node: Node): TypeScriptSymbol | undefined {
	const symbol = symbolAt(checker, node);
	return symbol === undefined ? undefined : targetOf(checker, symbol);
}

export function askSignatures({ api, checker }: Asked, calls: readonly CallLikeExpression[]): void {
	const { signatures } = answers(checker);
	ask(signatures, calls, (missing) => api.batch(...missing.map((call) => checker.getResolvedSignature.gen(call))));
}

export function signatureAt(checker: Checker, call: CallLikeExpression): Signature | undefined {
	const { signatures } = answers(checker);
	if (!signatures.has(call)) {
		signatures.set(call, checker.getResolvedSignature(call));
	}
	return signatures.get(call);
}

export function askTypes({ checker }: Asked, nodes: readonly Node[]): void {
	ask(answers(checker).located, nodes, (missing) => checker.getTypeAtLocation(missing));
}

export function typeAt(checker: Checker, node: Node): Type {
	const { located } = answers(checker);
	const type = located.get(node) ?? checker.getTypeAtLocation(node);
	located.set(node, type);
	return type;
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

function propertiesOf(type: Type): Map<string, TypeScriptSymbol | undefined> {
	const known = properties.get(type) ?? new Map<string, TypeScriptSymbol | undefined>();
	properties.set(type, known);
	return known;
}

export function askProperties({ api }: Asked, types: readonly Type[], names: readonly string[]): void {
	const missing = [...new Set(types)].flatMap((type) => names.filter((name) => !propertiesOf(type).has(name)).map((name) => ({ name, type })));
	const found = api.batch(...missing.map(({ name, type }) => type.getProperty.gen(name)));
	for (const [index, { name, type }] of missing.entries()) {
		propertiesOf(type).set(name, found[index]);
	}
}

export function propertyOf(type: Type, name: string): TypeScriptSymbol | undefined {
	const known = propertiesOf(type);
	if (!known.has(name)) {
		known.set(name, type.getProperty(name));
	}
	return known.get(name);
}

// Only a type that stands for another one has a constraint, so no other type costs a question.
export function constraintOf(checker: Checker, type: Type): Type | undefined {
	return type.flags & TypeFlags.Instantiable ? checker.getBaseConstraintOfType(type) : undefined;
}
