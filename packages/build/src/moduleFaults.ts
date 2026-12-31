import { type Expression, isIdentifier, isObjectLiteralExpression, isStringLiteral, type ObjectLiteralExpression } from "typescript/ast";
import type { SourceTree } from "#compiler/sourceTrees.ts";
import { keyOf } from "#contractsFile.ts";
import { initializerOf, moduleCalls, propertyOf } from "#moduleCalls.ts";

interface Named {
	readonly file: string;
	readonly middleware: Expression | undefined;
	readonly name: string;
	readonly variable: string;
}

export const READY_MODULES: readonly string[] = ["admin.errors", "admin.jobs", "admin.overview", "admin.sessions", "admin.users"];

function namedBy(definition: ObjectLiteralExpression) {
	const name = initializerOf(propertyOf(definition, "name"));
	return name !== undefined && isStringLiteral(name) ? name.text : undefined;
}

function modulesIn({ file, tree }: SourceTree): readonly Named[] {
	return moduleCalls(tree).flatMap(({ definition, variable }) => {
		if (definition === undefined || !isObjectLiteralExpression(definition) || !isIdentifier(variable.name)) {
			return [];
		}
		const name = namedBy(definition);
		return name === undefined ? [] : [{ file, middleware: initializerOf(propertyOf(definition, "middleware")), name, variable: variable.name.text }];
	});
}

function faultOf({ middleware, name }: Named) {
	if (READY_MODULES.some((ready) => keyOf(ready) === keyOf(name))) {
		return `has the name of the module behind a ready admin page, ${name}; give it another, such as admin.invites`;
	}
	return name.startsWith("admin.") && (middleware === undefined || middleware.getText() === "AuthenticatedUser")
		? "is an admin module; say who may call it, such as middleware: permissionMiddleware(ReadStatistics)"
		: undefined;
}

// What to change about modules that an app cannot serve, or cannot tell apart. The compiler would say it in a
// generated file, without the module's name.
export function moduleFaults(trees: readonly SourceTree[], place: (file: string) => string): readonly string[] {
	const modules = trees.flatMap(modulesIn);
	const twice = [...Map.groupBy(modules, ({ name }) => keyOf(name)).values()].filter(({ length }) => length > 1);
	return [
		...twice.map((group) => {
			const all = group.map(({ file, variable }) => `${variable} (${place(file)})`).join(" and ");
			return `${all} are both api.${keyOf(group[0]?.name ?? "")} in the browser; give one another name`;
		}),
		...modules.flatMap((module) => {
			const fault = faultOf(module);
			return fault === undefined ? [] : [`${place(module.file)}: ${module.variable} ${fault}`];
		}),
	];
}
