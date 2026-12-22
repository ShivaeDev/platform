import {
	isArrowFunction,
	isFunctionDeclaration,
	isFunctionExpression,
	isVariableStatement,
	type Node,
	type SourceFile as Tree,
} from "@typescript/native/ast";

const MADE_FUNCTION = /^(?:Effect\.fn(?:Untraced)?|vi\.fn)\(/u;

// The functions that a file declares for itself, as the node that holds their body.
export function topLevelHelpers(tree: Tree): readonly Node[] {
	return tree.statements.flatMap((statement): readonly Node[] => {
		if (isFunctionDeclaration(statement)) {
			return [statement];
		}
		const declarations = isVariableStatement(statement) ? statement.declarationList.declarations : [];
		return declarations.flatMap(({ initializer }) =>
			initializer !== undefined && (isArrowFunction(initializer) || isFunctionExpression(initializer) || MADE_FUNCTION.test(initializer.getText()))
				? [initializer]
				: [],
		);
	});
}
