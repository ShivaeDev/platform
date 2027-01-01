import type { AuthContext } from "better-auth";

export interface OwnerStorage {
	readonly internalAdapter: Pick<AuthContext["internalAdapter"], "deleteAccount" | "deleteUserSessions" | "findAccounts" | "updateUser">;
}

export function isPassword({ providerId }: { readonly providerId: string }) {
	return providerId === "credential";
}

// Somebody else may have made an account whose address is not theirs, and the owner of the address is here now. Only what they just showed leads there
// from now on, and whoever came in by an older way goes too. An old password goes last, so after a crash the owner's next code ends the rest.
export async function handToOwner({ internalAdapter }: OwnerStorage, userId: string, by: "code" | "password") {
	const ways = await internalAdapter.findAccounts(userId);
	for (const { id } of ways.filter((way) => !isPassword(way))) {
		await internalAdapter.deleteAccount(id);
	}
	await internalAdapter.deleteUserSessions(userId);
	for (const { id } of by === "code" ? ways.filter(isPassword) : []) {
		await internalAdapter.deleteAccount(id);
	}
	return internalAdapter.updateUser(userId, { emailVerified: true });
}
