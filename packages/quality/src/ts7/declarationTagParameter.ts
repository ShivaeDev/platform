import {
	type BindingName,
	type CallExpression,
	type Expression,
	type Identifier,
	isArrowFunction,
	isCallExpression,
	isElementAccessExpression,
	isFunctionDeclaration,
	isFunctionExpression,
	isFunctionTypeNode,
	isIdentifier,
	isMethodDeclaration,
	isMethodSignatureDeclaration,
	isNonNullExpression,
	isParameterDeclaration,
	isParenthesizedExpression,
	isPropertyAccessExpression,
	isPropertySignatureDeclaration,
	isShorthandPropertyAssignment,
	isSpreadElement,
	isVariableDeclaration,
	type Node,
	type ParameterDeclaration,
} from "@typescript/native/ast";
import { type Checker, SymbolFlags, type Type, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf, signatureDeclaration } from "#compiler/nodes.ts";
import { signatureAt, symbolAt } from "#compiler/symbols.ts";
import { presenceCheck } from "#ts7/presenceCheck.ts";
import { declarationOf, resolvedValue } from "#ts7/serviceModelSyntax.ts";

const RPC_MIDDLEWARE = "~effect/rpc/RpcMiddleware";

function implementationParameter(checker: Checker, parameter: ParameterDeclaration): ParameterDeclaration {
	const fn = parameter.parent;
	if (!(isFunctionDeclaration(fn) || isMethodDeclaration(fn)) || fn.body !== undefined || fn.name === undefined) {
		return parameter;
	}
	const implementation = declarationsOf(symbolAt(checker, fn.name)).find(
		(declaration) => (isFunctionDeclaration(declaration) || isMethodDeclaration(declaration)) && declaration.body !== undefined,
	);
	return implementation !== undefined && (isFunctionDeclaration(implementation) || isMethodDeclaration(implementation))
		? (implementation.parameters[fn.parameters.indexOf(parameter)] ?? parameter)
		: parameter;
}

function functionBody(parameter: ParameterDeclaration): Node | undefined {
	const fn = parameter.parent;
	return isFunctionDeclaration(fn) || isFunctionExpression(fn) || isArrowFunction(fn) || isMethodDeclaration(fn) ? fn.body : undefined;
}

function contextPick(checker: Checker, callee: Expression): boolean {
	const declaration = declarationOf(checker, isPropertyAccessExpression(callee) ? callee.name : callee);
	return (
		declaration !== undefined
		&& isVariableDeclaration(declaration)
		&& declaration.name.getText() === "pick"
		&& /\/effect\/(?:src|dist(?:\/dts)?)\/Context\.(?:d\.)?ts$/u.test(declaration.getSourceFile().fileName.replaceAll("\\", "/"))
	);
}

function middlewareMember(expression: Expression): boolean {
	return isPropertyAccessExpression(expression) && expression.name.text === "middleware";
}

function middlewareCall(checker: Checker, callee: Expression): boolean {
	if (middlewareMember(callee)) {
		return true;
	}
	const value = resolvedValue(checker, callee);
	return (
		isCallExpression(value)
		&& isPropertyAccessExpression(value.expression)
		&& value.expression.name.text === "bind"
		&& middlewareMember(value.expression.expression)
	);
}

function referredSymbol(checker: Checker, node: Identifier): TypeScriptSymbol | undefined {
	return isShorthandPropertyAssignment(node.parent) ? checker.getShorthandAssignmentValueSymbol(node.parent) : symbolAt(checker, node);
}

function everyReference(checker: Checker, body: Node, name: Identifier, permitted: (reference: Identifier) => boolean): boolean {
	const symbol = symbolAt(checker, name);
	function visit(node: Node): boolean {
		if (isIdentifier(node) && node !== name && referredSymbol(checker, node) === symbol && !permitted(node)) {
			return false;
		}
		return node.forEachChild((child) => !visit(child)) !== true;
	}
	return visit(body);
}

function calledMethod(checker: Checker, member: Expression): boolean {
	if (!(isCallExpression(member.parent) && member.parent.expression === member)) {
		return false;
	}
	return !isPropertyAccessExpression(member) || ((symbolAt(checker, member.name)?.flags ?? SymbolFlags.Method) & SymbolFlags.Method) !== 0;
}

export function declarationTagParameter(checker: Checker, carries: (type: Type) => boolean) {
	const known = new Map<ParameterDeclaration, boolean>();
	function middlewareTag(node: Node): boolean {
		return checker.getApparentType(checker.getTypeAtLocation(node)).getProperty(RPC_MIDDLEWARE) !== undefined;
	}
	function middlewareSignature(parameter: ParameterDeclaration): boolean {
		const member = isFunctionTypeNode(parameter.parent) ? parameter.parent.parent : parameter.parent;
		return (
			(isPropertySignatureDeclaration(member) || isMethodSignatureDeclaration(member))
			&& member.name.getText() === "middleware"
			&& middlewareTag(parameter)
		);
	}
	function forwardsDeclaration(call: CallExpression, argument: Expression): boolean {
		const target = signatureDeclaration(signatureAt(checker, call))?.parameters[call.arguments.indexOf(argument)];
		return target !== undefined && isParameterDeclaration(target) && !isSpreadElement(argument) && declarationOnly(target);
	}
	function declares(value: Expression): boolean {
		const argument = isSpreadElement(value.parent) ? value.parent : value;
		const call = argument.parent;
		if (!(isCallExpression(call) && call.arguments.includes(argument))) {
			return false;
		}
		return (
			contextPick(checker, call.expression)
			|| (middlewareCall(checker, call.expression) && middlewareTag(value))
			|| forwardsDeclaration(call, argument)
		);
	}
	function carrier(value: Expression): Expression {
		const parent = value.parent;
		if (isNonNullExpression(parent) || isParenthesizedExpression(parent)) {
			return carrier(parent);
		}
		if ((isPropertyAccessExpression(parent) || isElementAccessExpression(parent)) && parent.expression === value) {
			return carries(checker.getTypeAtLocation(parent)) ? carrier(parent) : parent;
		}
		return value;
	}
	function onlyDeclared(body: Node, name: BindingName, seen: { declared: boolean }): boolean {
		if (!isIdentifier(name)) {
			return name.elements.every(
				(element) => element.name === undefined || !carries(checker.getTypeAtLocation(element.name)) || onlyDeclared(body, element.name, seen),
			);
		}
		return everyReference(checker, body, name, (reference) => {
			const value = carrier(reference);
			if (!carries(checker.getTypeAtLocation(value))) {
				return !calledMethod(checker, value);
			}
			if (isVariableDeclaration(value.parent) && value.parent.initializer === value) {
				return onlyDeclared(body, value.parent.name, seen);
			}
			if (presenceCheck(checker, value)) {
				return true;
			}
			const declaration = declares(value);
			seen.declared ||= declaration;
			return declaration;
		});
	}
	function declarationOnly(declared: ParameterDeclaration): boolean {
		const parameter = implementationParameter(checker, declared);
		const cached = known.get(parameter);
		if (cached !== undefined) {
			return cached;
		}
		known.set(parameter, false);
		const body = functionBody(parameter);
		const seen = { declared: false };
		const result = middlewareSignature(parameter) || (body !== undefined && onlyDeclared(body, parameter.name, seen) && seen.declared);
		known.set(parameter, result);
		return result;
	}
	return declarationOnly;
}
