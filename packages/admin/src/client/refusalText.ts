import { Cause, Option, Predicate } from "effect";

interface Words {
	readonly otherwise: string;
	readonly refusals: Readonly<Record<string, string>>;
}

function refusalText(cause: Cause.Cause<unknown>, { otherwise, refusals }: Words) {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	const tag = Predicate.hasProperty(error, "_tag") ? String(error._tag) : "";
	return (Object.hasOwn(refusals, tag) ? refusals[tag] : undefined) ?? otherwise;
}

export function roleRefusal(cause: Cause.Cause<unknown>) {
	return refusalText(cause, {
		otherwise: "Could not change the role. Try again.",
		refusals: {
			Forbidden: "Permission required to assign roles.",
			LastRoleAssigner: "The last user who can assign roles cannot be removed. Assign another user permission to change roles first.",
		},
	});
}

export function deletionRefusal(cause: Cause.Cause<unknown>) {
	return refusalText(cause, {
		otherwise: "Could not delete the user. Try again.",
		refusals: {
			Forbidden: "Permission required to delete users.",
			LastRoleAssigner: "The last user who can manage users cannot be deleted. Give another user the same role first.",
			NotFound: "This user no longer exists.",
		},
	});
}
