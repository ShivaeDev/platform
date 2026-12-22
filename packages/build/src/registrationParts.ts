import {
	type InterfaceDeclaration,
	isIdentifier,
	isInterfaceDeclaration,
	isIntersectionTypeNode,
	isParenthesizedTypeNode,
	isPropertySignatureDeclaration,
	isStringLiteral,
	isTypeAliasDeclaration,
	isTypeLiteralNode,
	isTypeReferenceNode,
	isUnionTypeNode,
	type NodeArray,
	type SourceFile,
	SyntaxKind,
	type TypeAliasDeclaration,
	type TypeElement,
	type TypeNode,
} from "@typescript/native/ast";
import { Effect, Option } from "effect";
import { byText } from "#byText.ts";
import { Compiler } from "#compiler/service.ts";
import { textsOf } from "#inputs.ts";
import type { Project } from "#project.ts";

type LocalType = InterfaceDeclaration | TypeAliasDeclaration;

interface DeclaredProperty {
	readonly name: string;
	readonly never: boolean;
}

function declaredProperties(type: TypeNode, local: ReadonlyMap<string, LocalType>): readonly DeclaredProperty[] {
	if (isParenthesizedTypeNode(type)) {
		return declaredProperties(type.type, local);
	}
	if (isIntersectionTypeNode(type)) {
		return type.types.flatMap((each) => declaredProperties(each, local));
	}
	const referenced = isTypeReferenceNode(type) && isIdentifier(type.typeName) ? local.get(type.typeName.text) : undefined;
	if (referenced !== undefined) {
		return isTypeAliasDeclaration(referenced) ? declaredProperties(referenced.type, local) : membersOf(referenced.members);
	}
	return isTypeLiteralNode(type) ? membersOf(type.members) : [];
}

function membersOf(members: NodeArray<TypeElement>): readonly DeclaredProperty[] {
	return members.flatMap((member) =>
		isPropertySignatureDeclaration(member) && (isIdentifier(member.name) || isStringLiteral(member.name))
			? [{ name: member.name.text, never: member.type?.kind === SyntaxKind.NeverKeyword }]
			: [],
	);
}

function unionMembers(type: TypeNode): readonly TypeNode[] {
	if (isParenthesizedTypeNode(type)) {
		return unionMembers(type.type);
	}
	return isUnionTypeNode(type) ? type.types.flatMap(unionMembers) : [type];
}

export interface RegistrationParts {
	readonly names: readonly string[];
	// The installed declaration the names were read from.
	readonly texts: ReadonlyMap<string, string>;
	readonly unreadable: readonly string[];
}

function formsOf(appModule: LocalType, local: ReadonlyMap<string, LocalType>): readonly (readonly DeclaredProperty[])[] {
	return isTypeAliasDeclaration(appModule)
		? unionMembers(appModule.type).map((form) => declaredProperties(form, local))
		: [membersOf(appModule.members)];
}

// A property every form of AppModule may carry, which leaves out the group, handlers, module and name that tell the forms apart,
// so a part the server adds is one the look-alike check knows. An AppModule declared as an interface has one form, so each of its
// properties is a part.
export function registrationParts(declaration: SourceFile): readonly string[] {
	const local = new Map(
		declaration.statements.flatMap((statement): readonly (readonly [string, LocalType])[] =>
			isInterfaceDeclaration(statement) || isTypeAliasDeclaration(statement) ? [[statement.name.text, statement]] : [],
		),
	);
	const appModule = local.get("AppModule");
	const forms = appModule === undefined ? [] : formsOf(appModule, local);
	const names = [...new Set(forms.flat().map(({ name }) => name))].sort(byText);
	return names.filter((name) => forms.every((properties) => properties.some((property) => property.name === name && !property.never)));
}

export const registrationPartsOf = Effect.fn("Build.registrationPartsOf")(function* ({ config, root }: Project) {
	const compiler = yield* Compiler;
	const declaration = yield* compiler.resolvedModule(config, root, "@shivaedev/server/AppModule.ts");
	const texts = yield* textsOf(Option.toArray(declaration));
	const trees = yield* compiler.sourceTrees([...texts].map(([file, text]) => ({ file, text })));
	const read = trees.map(({ file, tree }) => ({ file, names: registrationParts(tree) }));
	const parts: RegistrationParts = {
		names: read.flatMap(({ names }) => names),
		texts,
		unreadable: read
			.filter(({ names }) => names.length === 0)
			.map(
				({ file }) =>
					`${file}: declares no AppModule type alias or interface with a property every form of registration may carry, so the generator cannot refuse a registration written without \`satisfies AppModule\`; install @shivaedev/server and @shivaedev/build from the same Platform release`,
			),
	};
	return parts;
});
