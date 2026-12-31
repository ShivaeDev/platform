import { isArrayLiteralExpression, isIdentifier, type ObjectLiteralExpression } from "typescript/ast";
import { initializerOf, propertyOf } from "#moduleCalls.ts";

export function ownModuleIn(literal: ObjectLiteralExpression, own: ReadonlySet<string>): string | undefined {
	const admin = initializerOf(propertyOf(literal, "admin"));
	const named = [initializerOf(propertyOf(literal, "module")), ...(admin !== undefined && isArrayLiteralExpression(admin) ? admin.elements : [])];
	return named.flatMap((each) => (each !== undefined && isIdentifier(each) && own.has(each.text) ? [each.text] : [])).at(0);
}

export function servedAlready(registration: string, module: string): string {
	return `${registration} names ${module}, which is served because its file exports it; take ${module} out, and delete a registration that holds nothing else`;
}
