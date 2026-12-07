import type ts from "typescript";

export function sameMembers(left: readonly ts.Type[], right: readonly ts.Type[]): boolean {
	return left.length === right.length && left.every((member) => right.some((other) => sameType(member, other)));
}

// An application's own alias of a union or intersection is a different type object from the schema's Type, with the same members.
function sameType(left: ts.Type, right: ts.Type): boolean {
	return (
		left === right
		|| (left.isUnion() && right.isUnion() && sameMembers(left.types, right.types))
		|| (left.isIntersection() && right.isIntersection() && sameMembers(left.types, right.types))
	);
}
