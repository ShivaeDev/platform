import {
	type Expression,
	isCallExpression,
	isMethodDeclaration,
	isObjectLiteralExpression,
	isVariableDeclaration,
	type Node,
	type ObjectLiteralExpression,
} from "typescript/ast";
import { type Checker, SymbolFlags, type Type, TypeFlags } from "typescript/sync";
import { copiedCode } from "#copiedCode.ts";
import type { Failure, OperationFacts } from "#facts.ts";
import { failuresOf } from "#failuresOf.ts";
import { initializerOf, propertyOf } from "#moduleCalls.ts";
import { type TypeReading, typeArguments } from "#typeReading.ts";
import { DECODE_IT, wireForm } from "#wireForm.ts";

export interface OperationReading {
	readonly moduleName: string;
	readonly reading: (label: string) => TypeReading;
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
function refuseUnread(context: OperationReading, label: string, literal: ObjectLiteralExpression) {
	const reading = context.reading(label);
	const run = propertyOf(literal, "run");
	const signature = run !== undefined && isMethodDeclaration(run) ? reading.checker.getSignatureFromDeclaration(run) : undefined;
	const returned = signature === undefined ? undefined : typeArguments(reading.checker, signature.getReturnType())[1];
	if (returned !== undefined && returned.flags & TypeFlags.Any) {
		reading.refuse(returned, "success", DECODE_IT);
	} else if (run !== undefined && !(isMethodDeclaration(run) && run.asteriskToken !== undefined)) {
		context.refuse(`${label}: run is not a generator method; write it as *run(payload) { ... } and yield* the effects it needs`);
	} else {
		context.refuse(`${label}: run's result cannot be read; fix its compile errors, listed above`);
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
	const reading = context.reading(context.moduleName);
	const found = declarationOf(reading.checker, element);
	if (found === undefined) {
		context.refuse(`${context.moduleName}: ${element.getText()} in operations is not a const built by query or command with an object literal`);
		return undefined;
	}
	const type = reading.checker.getTypeAtLocation(found.declaration);
	const name = textOf(reading.checker, type, "name") ?? element.getText();
	const kind = textOf(reading.checker, type, "kind") === "command" ? "command" : "query";
	const label = `${context.moduleName}.${name}`;
	const [success, runError] = effectArguments(reading.checker, type, "run", found.declaration);
	if (success === undefined) {
		refuseUnread(context, label, found.literal);
	}
	const [, policyError] = kind === "query" ? effectArguments(reading.checker, type, "readPolicy", found.declaration) : [];
	const payload = initializerOf(propertyOf(found.literal, "payload"));
	const file = found.declaration.getSourceFile().fileName;
	const runFailures = failuresOf(context.reading(label), runError === undefined ? [] : [runError]);
	const policyFailures = failuresOf(context.reading(label), policyError === undefined ? [] : [policyError]);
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
				: copiedCode({ checker: reading.checker, label: `${label} payload`, program: reading.program, refuse: context.refuse }, payload),
		success: success === undefined ? undefined : wireForm(context.reading(label), success, "success"),
	};
}
