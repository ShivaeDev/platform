import { relative } from "node:path";
import {
	type Declaration,
	getCombinedModifierFlags,
	isMethodDeclaration,
	isObjectLiteralExpression,
	isParameterDeclaration,
	isPrivateIdentifier,
	isPropertyAssignment,
	isPropertyDeclaration,
	ModifierFlags,
	type ParameterDeclaration,
	type SignatureDeclaration,
	type SourceFile,
} from "@typescript/native/ast";
import { type Checker, type Signature, type Type, TypeFlags, type Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsOf, isUnionOrIntersection, signatureDeclaration } from "#compiler/nodes.ts";
import { propertyOf, typeOf } from "#compiler/symbols.ts";
import type { Finding } from "#rule.ts";
import { declarationTagParameter } from "#ts7/declarationTagParameter.ts";
import { foreignResources } from "#ts7/foreignResources.ts";
import { frameworkCallback, parameterSite } from "#ts7/frameworkCallback.ts";
import { localFunctions } from "#ts7/localFunctions.ts";
import { ownedServiceParameters } from "#ts7/ownedServiceParameters.ts";
import { plainFunction } from "#ts7/plainFunction.ts";
import { reactComponent, reactPropParameters } from "#ts7/reactComponent.ts";
import { layerConstructor } from "#ts7/rules/effect/layerConstructor.ts";
import { publicFunctions } from "#ts7/rules/effect/publicFunctions.ts";
import type { serviceTypes } from "#ts7/rules/effect/serviceTypes.ts";

function publicDeclaration(declaration: Declaration, local: ReadonlySet<SourceFile>): boolean {
	if (!local.has(declaration.getSourceFile()) || getCombinedModifierFlags(declaration) & (ModifierFlags.Private | ModifierFlags.Protected)) {
		return false;
	}
	return !((isMethodDeclaration(declaration) || isPropertyDeclaration(declaration)) && isPrivateIdentifier(declaration.name));
}

function implementationParameter(checker: Checker, parameter: ParameterDeclaration, services: ReturnType<typeof serviceTypes>): boolean {
	const fn = parameter.parent;
	const property = isPropertyAssignment(fn.parent) ? fn.parent : fn;
	const object = property.parent;
	return isObjectLiteralExpression(object) && services.implementation(checker.getTypeAtLocation(object));
}

export function serviceFindings(
	root: string,
	sources: readonly SourceFile[],
	checker: Checker,
	services: ReturnType<typeof serviceTypes>,
): readonly Finding[] {
	const resource = foreignResources(checker, sources);
	const owned = ownedServiceParameters(checker, sources);
	const props = reactPropParameters(checker, sources);
	const declarationTag = declarationTagParameter(checker, services.carries);
	const findings = new Map<ParameterDeclaration, Finding>();
	const visited = new Set<Type>();
	const activeSignatures = new Set<SignatureDeclaration>();
	const local = new Set(sources);
	function constructsLayer(signature: Signature): boolean {
		const declaration = signatureDeclaration(signature);
		return declaration !== undefined && layerConstructor(checker, declaration);
	}
	function parameterFinding(symbol: TypeScriptSymbol, signature?: Signature): void {
		const type = typeOf(checker, symbol);
		if (!services.carries(type)) {
			return;
		}
		for (const parameter of declarationsOf(symbol)) {
			if (
				!(isParameterDeclaration(parameter) && local.has(parameter.getSourceFile()))
				|| implementationParameter(checker, parameter, services)
				|| resource(parameter)
				|| owned(parameter)
				|| (plainFunction(checker, parameter.parent) && !services.carriesBeyondClientHandles(type))
				|| declarationTag(parameter)
				|| frameworkCallback(checker, parameter.parent, local)
				|| reactComponent(checker, parameter.parent)
				|| props.has(parameter)
				|| (signature !== undefined
					&& (checker.getTypePredicateOfSignature(signature) !== undefined
						|| constructsLayer(signature)
						|| propertyOf(signature.getReturnType(), "~effect/Layer") !== undefined))
			) {
				continue;
			}
			const site = parameterSite(checker, parameter, local);
			const source = site.getSourceFile();
			const file = relative(root, source.fileName).replaceAll("\\", "/");
			findings.set(site, {
				file,
				line: source.getLineAndCharacterOfPosition(site.getStart(source)).line + 1,
				message: `Parameter ${site.name.getText(source)} carries a service. Read services from Effect's environment instead of passing them; return an Effect or Stream with requirements. Service implementation methods and Layer constructors are accepted; only test-support/ folders are exempt, not adapters/.`,
			});
		}
	}
	function signatureFinding(signature: Signature): void {
		const declaration = signatureDeclaration(signature);
		if (
			declaration === undefined
			|| !local.has(declaration.getSourceFile())
			|| layerConstructor(checker, declaration)
			|| checker.getTypePredicateOfSignature(signature) !== undefined
		) {
			return;
		}
		const result = signature.getReturnType();
		if (propertyOf(result, "~effect/Layer") !== undefined) {
			return;
		}
		for (const parameter of signature.getParameters()) {
			parameterFinding(parameter);
		}
		if (activeSignatures.has(declaration)) {
			return;
		}
		activeSignatures.add(declaration);
		surface(result);
		activeSignatures.delete(declaration);
	}
	function members(type: Type): void {
		if (isUnionOrIntersection(type)) {
			for (const part of type.getTypes()) {
				surface(part);
			}
		}
		for (const index of checker.getIndexInfosOfType(type)) {
			surface(index.valueType);
		}
		for (const signature of type.getConstructSignatures()) {
			surface(signature.getReturnType());
		}
		for (const property of type
			.getProperties()
			.filter((candidate) => declarationsOf(candidate).some((declaration) => publicDeclaration(declaration, local)))) {
			surface(typeOf(checker, property));
		}
	}
	function surface(type: Type): void {
		if (visited.has(type) || !(type.flags & (TypeFlags.Object | TypeFlags.Intersection | TypeFlags.Union))) {
			return;
		}
		visited.add(type);
		const signatures = type.getCallSignatures();
		const returnsLayer = signatures.some(constructsLayer);
		if (services.computation(type) || (!returnsLayer && services.implementation(type))) {
			return;
		}
		members(type);
		for (const signature of signatures) {
			signatureFinding(signature);
		}
	}
	publicFunctions(sources, checker, surface);
	localFunctions(sources, checker, (signature) => {
		for (const parameter of signature.getParameters()) {
			parameterFinding(parameter, signature);
		}
	});
	return [...findings.values()];
}
