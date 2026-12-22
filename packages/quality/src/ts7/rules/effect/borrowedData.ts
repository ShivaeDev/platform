import { type Checker, SymbolFlags, type Type, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { typeOf } from "#compiler/symbols.ts";

function declaringPackage(symbol: TypeScriptSymbol | undefined): string {
	const fileName = declarationsOf(symbol)[0]?.getSourceFile().fileName.replaceAll("\\", "/") ?? "";
	const installed = fileName.split("/node_modules/");
	if (installed.length === 1) {
		return "";
	}
	const [scope = "", name = ""] = (installed.at(-1) ?? "").split("/");
	return scope.startsWith("@") ? `${scope}/${name}` : scope;
}

const PROTOCOL = /\/effect\/(?:src|dist)\/(?:Equal|Hash|Inspectable|Pipeable)\.(?:d\.)?ts$/u;

// Effect's value protocols (pipe, equality, hashing, inspection) give a value no behaviour of its own.
function protocolMethod(checker: Checker, property: TypeScriptSymbol): boolean {
	const callable = (property.flags & SymbolFlags.Method) !== 0 || typeOf(checker, property).getCallSignatures().length > 0;
	return !callable || declarationsOf(property).every((declaration) => PROTOCOL.test(declaration.getSourceFile().fileName.replaceAll("\\", "/")));
}

// A token shaped Redacted<string> is known by its tag, since that type is ordinary data elsewhere; a foreign shape with behaviour, such as a Node server, still counts. A bare Context.Service(...) call's type is effect's own, so only a named service owns a shape.
export function borrowedData(checker: Checker, service: Type, shape: Type, name: string | undefined): boolean {
	const owner = declaringPackage(shape.getAliasSymbol() ?? shape.getSymbol());
	return (
		owner !== ""
		&& (name === undefined || owner !== declaringPackage(service.getSymbol()))
		&& shape.getCallSignatures().length === 0
		&& shape.getProperties().every((property) => protocolMethod(checker, property))
	);
}
