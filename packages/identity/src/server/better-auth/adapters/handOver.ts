import type { GenericEndpointContext } from "better-auth";
import { endAddressChanges } from "#server/better-auth/adapters/confirmNewAddress.ts";

export type EndAccess = (userId: string, signal: AbortSignal | undefined) => Promise<void>;

interface Way {
	readonly providerId: string;
}

function isPassword({ providerId }: Way) {
	return providerId === "credential";
}

// Somebody else may have made an account with an address that is not theirs, and a click on a link in a mail may even have confirmed it for them.
// A password is from before the app mailed codes, and whoever set it may be that person.
export function needsHandOver({ emailVerified }: { readonly emailVerified: boolean }, ways: readonly Way[] = []) {
	return !emailVerified || ways.some(isPassword);
}

// The owner of the address is here now, and everything from before ends. The sessions go first, so nobody adds anything meanwhile. What says that
// the account needs this goes last, so after a crash the next code ends the rest.
export async function handOver(ctx: GenericEndpointContext, userId: string, endAccess: EndAccess) {
	const { internalAdapter } = ctx.context;
	await internalAdapter.deleteUserSessions(userId);
	await endAddressChanges(ctx, userId);
	await endAccess(userId, ctx.request?.signal);
	const ways = await internalAdapter.findAccounts(userId);
	for (const way of ways.toSorted((one, other) => Number(isPassword(one)) - Number(isPassword(other)))) {
		await internalAdapter.deleteAccount(way.id);
	}
	return internalAdapter.updateUser(userId, { emailVerified: true });
}
