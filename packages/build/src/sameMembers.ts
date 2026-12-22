import type { Checker, Type } from "@typescript/native/sync";

export function sameMembers(checker: Checker, left: readonly Type[], right: readonly Type[]): boolean {
	return left.length === right.length && left.every((member) => right.some((other) => sameType(checker, member, other)));
}

// An application's own alias of a union or intersection is a different type object from the schema's Type. A union's alias has the
// same members; a brand's alias, such as { cents: number } & Brand<"Price">, may spell its object member anew, so two intersections
// also match when each is assignable to the other.
function sameType(checker: Checker, left: Type, right: Type): boolean {
	return (
		left === right
		|| (left.isUnionType() && right.isUnionType() && sameMembers(checker, left.getTypes(), right.getTypes()))
		|| (left.isIntersectionType()
			&& right.isIntersectionType()
			&& (sameMembers(checker, left.getTypes(), right.getTypes())
				|| (checker.isTypeAssignableTo(left, right) && checker.isTypeAssignableTo(right, left))))
	);
}
