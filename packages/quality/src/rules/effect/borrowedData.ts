import ts from "typescript";

function declaringPackage(symbol: ts.Symbol | undefined): string {
	const fileName = symbol?.declarations?.[0]?.getSourceFile().fileName.replaceAll("\\", "/") ?? "";
	const installed = fileName.split("/node_modules/");
	if (installed.length === 1) {
		return "";
	}
	const [scope = "", name = ""] = (installed.at(-1) ?? "").split("/");
	return scope.startsWith("@") ? `${scope}/${name}` : scope;
}

const PROTOCOL = /\/effect\/(?:src|dist)\/(?:Equal|Hash|Inspectable|Pipeable)\.(?:d\.)?ts$/u;

// Effect's value protocols (pipe, equality, hashing, inspection) give a value no behaviour of its own.
function protocolMethod(checker: ts.TypeChecker, property: ts.Symbol): boolean {
	const callable = (property.flags & ts.SymbolFlags.Method) !== 0 || checker.getTypeOfSymbol(property).getCallSignatures().length > 0;
	return !callable || (property.declarations ?? []).every((declaration) => PROTOCOL.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")));
}

// A token shaped Redacted<string> is known by its tag, since that type is ordinary data elsewhere; a foreign shape with behaviour, such as a Node server, still counts. A bare Context.Service(...) call's type is effect's own, so only a named service owns a shape.
export function borrowedData(checker: ts.TypeChecker, service: ts.Type, shape: ts.Type, name: string | undefined): boolean {
	const owner = declaringPackage(shape.aliasSymbol ?? shape.getSymbol());
	return (
		owner !== ""
		&& (name === undefined || owner !== declaringPackage(service.getSymbol()))
		&& shape.getCallSignatures().length === 0
		&& shape.getProperties().every((property) => protocolMethod(checker, property))
	);
}
