import { isObjectLiteralExpression, isParameterDeclaration, isPropertyAssignment, type Node, type ParameterDeclaration } from "typescript/ast";
import { type Checker, type Type, TypeFlags } from "typescript/sync";
import { clientHandle } from "#clientHandle.ts";
import { declarationsOf } from "#compiler/nodes.ts";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import { propertyOf, typeAt, typeOf } from "#compiler/symbols.ts";
import { frameworkCallback } from "#frameworkCallback.ts";
import { nonEmptyContext } from "#nonEmptyContext.ts";
import { ownedServiceParameters } from "#ownedServiceParameters.ts";
import { plainFunction } from "#plainFunction.ts";
import type { Finding } from "#rule.ts";
import { optionsOnly } from "#rules/effect/optionsOnly.ts";
import { serviceShape } from "#rules/effect/serviceShape.ts";
import { HANDLES } from "#rules/effect/serviceTypes.ts";
import { writtenServices } from "#rules/effect/writtenServices.ts";

function serviceKey(type: Type): boolean {
	return propertyOf(type, "~effect/Context/Service") !== undefined;
}

// RpcMiddleware.AnyService and Context.Key<any, any> name no service, so a function can only declare them and never use what they stand for.
// A key identified by a string, such as a job queue, is data of its own, and what it needs still shows in the requirements of its Effects.
function namesService(checker: Checker, key: Type): boolean {
	const property = propertyOf(key, "Identifier");
	const identifier = property && typeOf(checker, property);
	return (
		identifier === undefined || ((checker.getBaseConstraintOfType(identifier) ?? identifier).flags & (TypeFlags.Any | TypeFlags.StringLike)) === 0
	);
}

// A key is itself an Effect that yields its service, so it is decided before the computations.
function carriesService(checker: Checker, type: Type): boolean {
	if (serviceKey(type)) {
		return namesService(checker, type);
	}
	const context = propertyOf(type, "~effect/Context");
	return context === undefined
		? !(HANDLES.some((brand) => propertyOf(type, brand) !== undefined) || optionsOnly(checker, type))
		: nonEmptyContext(checker, typeOf(checker, context));
}

function implementsService(checker: Checker, fn: Node): boolean {
	const object = (isPropertyAssignment(fn.parent) ? fn.parent : fn).parent;
	if (!isObjectLiteralExpression(object)) {
		return false;
	}
	const type = checker.getContextualType(object);
	return [type?.getSymbol(), type?.getAliasSymbol()].flatMap((symbol) => declarationsOf(symbol)).some(serviceShape);
}

function buildsLayerOrGuards(checker: Checker, fn: ParameterDeclaration["parent"]): boolean {
	const signature = checker.getSignatureFromDeclaration(fn);
	return (
		signature !== undefined
		&& (checker.getTypePredicateOfSignature(signature) !== undefined || propertyOf(signature.getReturnType(), "~effect/Layer") !== undefined)
	);
}

export function serviceFindings(files: readonly ProgramFile[], compiled: PackageProgram): readonly Finding[] {
	const { checker } = compiled;
	const sources = files.map(({ tree }) => tree);
	const named = writtenServices(compiled, sources);
	const owned = ownedServiceParameters(compiled, sources);
	function carries(parameter: ParameterDeclaration): boolean {
		const fn = parameter.parent;
		if (parameter.type === undefined || !("body" in fn) || fn.body === undefined) {
			return false;
		}
		const services = named(parameter.type)
			.map((type) => typeAt(checker, type))
			.filter((type) => carriesService(checker, type));
		return (
			services.length > 0
			&& !(services.every(clientHandle) && plainFunction(checker, fn))
			&& !(implementsService(checker, fn) || frameworkCallback(checker, fn) || owned(parameter) || buildsLayerOrGuards(checker, fn))
		);
	}
	return files.flatMap((file) => {
		const findings: Finding[] = [];
		function visit(node: Node): void {
			if (isParameterDeclaration(node) && carries(node)) {
				findings.push(
					findingAt(
						file,
						node,
						`Parameter ${node.name.getText(file.tree)} carries a service. Read services from Effect's environment instead of passing them; return an Effect or Stream with requirements. Service implementation methods and Layer constructors are accepted; only test-support/ folders are exempt, not adapters/.`,
					),
				);
			}
			node.forEachChild(visit);
		}
		visit(file.tree);
		return findings;
	});
}
