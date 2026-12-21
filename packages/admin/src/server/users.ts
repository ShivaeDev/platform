import { DateTime, Effect } from "effect";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AssignRoles, DeleteUsers } from "@shivaedev/identity/roles.ts";
import { requirePermission } from "@shivaedev/identity/server/requirePermission.ts";
import { UserDirectory } from "@shivaedev/identity/server/UserDirectory.ts";
import type { UserListInput } from "@shivaedev/identity/users.ts";
import { ReadUsers } from "#permissions.ts";
import type { ChangeRoleInput } from "#users/ChangeRoleInput.ts";

export const listUsers = Effect.fn("Admin.listUsers")(function* (input: typeof UserListInput.Type) {
	yield* requirePermission(ReadUsers);
	return yield* (yield* UserDirectory).list(input);
});

export const changeUserRole = Effect.fn("Admin.changeUserRole")(function* (input: ChangeRoleInput) {
	yield* requirePermission(AssignRoles);
	const actor = yield* SessionUser;
	const changed = yield* (yield* UserDirectory).assignRole(input.userId, input.role);
	if (changed) {
		const changedAt = DateTime.formatIso(yield* DateTime.now);
		yield* Effect.logInfo("User role changed").pipe(Effect.annotateLogs({ actorId: actor.id, changedAt, role: input.role, targetId: input.userId }));
	}
});

// Deleting your own account asks for your password on the account page; this operation takes no password, so it never deletes the caller.
export const deleteUser = Effect.fn("Admin.deleteUser")(function* (input: { readonly userId: string }) {
	yield* requirePermission(DeleteUsers);
	const actor = yield* SessionUser;
	if (input.userId === actor.id) {
		return yield* new Forbidden({ message: "Delete your own account from your account settings." });
	}
	yield* (yield* UserDirectory).deleteUser(input.userId);
	const deletedAt = DateTime.formatIso(yield* DateTime.now);
	yield* Effect.logInfo("User deleted").pipe(Effect.annotateLogs({ actorId: actor.id, deletedAt, targetId: input.userId }));
});
