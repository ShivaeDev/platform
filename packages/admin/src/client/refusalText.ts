import { Cause, Option, Predicate } from "effect";

function says(message: string) {
	return () => ({ message });
}

// The reasons that a person can do something about, by the tag of the failure.
export const ROLE_REFUSALS = {
	Forbidden: says("Permission required to assign roles."),
	LastRoleAssigner: says("The last user who can assign roles cannot be removed. Assign another user permission to change roles first."),
};
export const DELETION_REFUSALS = {
	Forbidden: says("Permission required to delete users."),
	LastRoleAssigner: says("The last user who can manage users cannot be deleted. Give another user the same role first."),
	NotFound: says("This user no longer exists."),
};

function refusalText(cause: Cause.Cause<unknown>, refusals: Readonly<Record<string, ReturnType<typeof says>>>, otherwise: string) {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	const tag = Predicate.hasProperty(error, "_tag") ? String(error._tag) : "";
	return (Object.hasOwn(refusals, tag) ? refusals[tag]?.().message : undefined) ?? otherwise;
}

export function roleRefusal(cause: Cause.Cause<unknown>) {
	return refusalText(cause, ROLE_REFUSALS, "Could not change the role. Try again.");
}

export function deletionRefusal(cause: Cause.Cause<unknown>) {
	return refusalText(cause, DELETION_REFUSALS, "Could not delete the user. Try again.");
}
