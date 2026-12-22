import {
	type Declaration,
	getCombinedModifierFlags,
	isMethodDeclaration,
	isPrivateIdentifier,
	isPropertyDeclaration,
	ModifierFlags,
	type SourceFile,
} from "@typescript/native/ast";
import type { Type, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf } from "#compiler/nodes.ts";

function publicDeclaration(declaration: Declaration, local: ReadonlySet<SourceFile>): boolean {
	if (!local.has(declaration.getSourceFile()) || getCombinedModifierFlags(declaration) & (ModifierFlags.Private | ModifierFlags.Protected)) {
		return false;
	}
	return !((isMethodDeclaration(declaration) || isPropertyDeclaration(declaration)) && isPrivateIdentifier(declaration.name));
}

export function publicProperties(type: Type, local: ReadonlySet<SourceFile>): readonly TypeScriptSymbol[] {
	return type.getProperties().filter((property) => declarationsOf(property).some((declaration) => publicDeclaration(declaration, local)));
}
