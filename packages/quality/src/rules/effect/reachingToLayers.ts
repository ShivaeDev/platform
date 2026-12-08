import ts from "typescript";

const RPC_GROUP = /\/effect\/(?:src|dist(?:\/dts)?)\/(?:unstable\/)?rpc\/RpcGroup\.(?:d\.)?ts$/u;

export function aliased(checker: ts.TypeChecker, symbol: ts.Symbol | undefined): ts.Symbol | undefined {
	return symbol !== undefined && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

export function nativeToLayer(
	checker: ts.TypeChecker,
	node: ts.Node,
): node is ts.CallExpression & { readonly expression: ts.PropertyAccessExpression } {
	return (
		ts.isCallExpression(node)
		&& ts.isPropertyAccessExpression(node.expression)
		&& node.expression.name.text === "toLayer"
		&& (checker.getSymbolAtLocation(node.expression.name)?.declarations ?? []).some((declaration) =>
			RPC_GROUP.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")),
		)
	);
}

function bindingOf(checker: ts.TypeChecker, identifier: ts.Identifier): ts.Symbol | undefined {
	return aliased(
		checker,
		ts.isShorthandPropertyAssignment(identifier.parent)
			? checker.getShorthandAssignmentValueSymbol(identifier.parent)
			: checker.getSymbolAtLocation(identifier),
	);
}

// The Layer a registration's handlers come from may be built elsewhere and merged or piped on the way, so every native toLayer in the expression, and in the initializers of the bindings it reads, reaches the host.
export function reachingToLayers(checker: ts.TypeChecker, expression: ts.Expression, visited: Set<ts.Symbol>): readonly ts.Node[] {
	const found: ts.Node[] = [];
	function visit(node: ts.Node): void {
		if (nativeToLayer(checker, node)) {
			found.push(node);
		}
		const symbol = ts.isIdentifier(node) ? bindingOf(checker, node) : undefined;
		const declaration = symbol?.valueDeclaration;
		if (
			symbol !== undefined
			&& !visited.has(symbol)
			&& declaration !== undefined
			&& ts.isVariableDeclaration(declaration)
			&& declaration.initializer !== undefined
		) {
			visited.add(symbol);
			visit(declaration.initializer);
		}
		ts.forEachChild(node, visit);
	}
	visit(expression);
	return found;
}
