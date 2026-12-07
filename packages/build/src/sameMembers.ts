import type ts from "typescript";

export function sameMembers(checker: ts.TypeChecker, left: readonly ts.Type[], right: readonly ts.Type[]): boolean {
	return left.length === right.length && left.every((member) => right.some((other) => sameType(checker, member, other)));
}

// An application's own alias of a union or intersection is a different type object from the schema's Type. A union's alias has the
// same members; a brand's alias, such as { cents: number } & Brand<"Price">, may spell its object member anew, so two intersections
// also match when each is assignable to the other.
function sameType(checker: ts.TypeChecker, left: ts.Type, right: ts.Type): boolean {
	return (
		left === right
		|| (left.isUnion() && right.isUnion() && sameMembers(checker, left.types, right.types))
		|| (left.isIntersection()
			&& right.isIntersection()
			&& (sameMembers(checker, left.types, right.types) || (checker.isTypeAssignableTo(left, right) && checker.isTypeAssignableTo(right, left))))
	);
}
