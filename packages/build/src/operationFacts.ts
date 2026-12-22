import {
	type Expression,
	isCallExpression,
	isMethodDeclaration,
	isObjectLiteralExpression,
	isVariableDeclaration,
	type Node,
	type ObjectLiteralExpression,
} from "@typescript/native/ast";
import { type Checker, type Program, SymbolFlags, type Type, TypeFlags } from "@typescript/native/sync";
import { copiedCode } from "#copiedCode.ts";
import type { Failure, OperationFacts } from "#facts.ts";
import { failuresOf } from "#failuresOf.ts";
import { initializerOf, propertyOf } from "#moduleCalls.ts";
import { type TypeReading, typeArguments } from "#typeReading.ts";
import { wireForm } from "#wireForm.ts";

export interface OperationReading {
	readonly checker: Checker;
	readonly moduleName: string;
	readonly program: Program;
	readonly reading: (label: string, operation: string) => TypeReading;
	readonly refuse: (message: string) => void;
}

function declarationOf(checker: Checker, element: Expression) {
	const symbol = checker.getSymbolAtLocation(element);
	const target = symbol !== undefined && symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
	const declaration = target?.valueDeclaration?.resolve();
	const call = declaration !== undefined && isVariableDeclaration(declaration) ? declaration.initializer : undefined;
	const literal = call !== undefined && isCallExpression(call) ? call.arguments[1] : undefined;
	return declaration === undefined || literal === undefined || !isObjectLiteralExpression(literal) ? undefined : { declaration, literal };
}

// What an Effect-returning property of the operation succeeds and fails with.
function effectArguments(checker: Checker, owner: Type, property: string, at: Node): readonly Type[] {
	const symbol = owner.getProperty(property);
	const [signature] = symbol === undefined ? [] : checker.getTypeOfSymbolAtLocation(symbol, at).getCallSignatures();
	return signature === undefined ? [] : typeArguments(checker, signature.getReturnType());
}

function textOf(checker: Checker, owner: Type, property: string): string | undefined {
	const symbol = owner.getProperty(property);
	const value = symbol === undefined ? undefined : checker.getTypeOfSymbol(symbol);
	return value?.isStringLiteralType() === true ? value.value : undefined;
}

// Without run's types the operation did not compile; a run returning any is the common cause, and gets its own message.
function refuseUnread(context: OperationReading, reading: TypeReading, label: string, literal: ObjectLiteralExpression) {
	const run = propertyOf(literal, "run");
	const signature = run !== undefined && isMethodDeclaration(run) ? reading.checker.getSignatureFromDeclaration(run) : undefined;
	const returned = signature === undefined ? undefined : typeArguments(reading.checker, signature.getReturnType())[1];
	if (returned !== undefined && returned.flags & TypeFlags.Any) {
		wireForm(reading, returned, "success");
	} else {
		context.refuse(`${label}: run's result cannot be read; fix the compile errors on the operation first`);
	}
}

function refuseLocalRejections(context: OperationReading, label: string, file: string, source: "run" | "readPolicy", failures: readonly Failure[]) {
	for (const failure of failures) {
		if (failure.kind === "class" && failure.declared.file === file) {
			context.refuse(
				`${label}: ${source} fails with ${failure.declared.className} (${failure.tag}), which is declared in ${file}, the operation's own file; move the class to a module the operation imports, such as the module's model file`,
			);
		}
	}
}

export function operationFacts(context: OperationReading, element: Expression): OperationFacts | undefined {
	const { checker } = context;
	const found = declarationOf(checker, element);
	if (found === undefined) {
		context.refuse(`${context.moduleName}: ${element.getText()} in operations is not a const built by query or command with an object literal`);
		return undefined;
	}
	const type = checker.getTypeAtLocation(found.declaration);
	const name = textOf(checker, type, "name") ?? element.getText();
	const kind = textOf(checker, type, "kind") === "command" ? "command" : "query";
	const label = `${context.moduleName}.${name}`;
	const file = found.declaration.getSourceFile().fileName;
	const reading = context.reading(label, file);
	const [success, runError] = effectArguments(checker, type, "run", found.declaration);
	if (success === undefined) {
		refuseUnread(context, reading, label, found.literal);
	}
	const [, policyError] = kind === "query" ? effectArguments(checker, type, "readPolicy", found.declaration) : [];
	const payload = initializerOf(propertyOf(found.literal, "payload"));
	const runFailures = failuresOf(reading, runError === undefined ? [] : [runError]);
	const policyFailures = failuresOf(reading, policyError === undefined ? [] : [policyError]);
	refuseLocalRejections(context, label, file, "run", runFailures);
	refuseLocalRejections(context, label, file, "readPolicy", policyFailures);
	const failures = [...runFailures, ...policyFailures];
	return {
		failures,
		kind,
		name,
		payload:
			payload === undefined
				? undefined
				: copiedCode({ checker, label: `${label} payload`, program: context.program, refuse: context.refuse }, payload),
		success: success === undefined ? undefined : wireForm(reading, success, "success"),
	};
}
