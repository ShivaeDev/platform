import type { Html } from "effect/ui/html";
import type { Profile } from "#account.ts";
import { pageAddress } from "#pageAddress.ts";

// The end of the address that opens a dialog again for somebody who signed in once more. It names one of their ways to sign in, because at
// the provider they may have picked an account that belongs to somebody else here, or that made a new one.
export function leftDialog(name: string, { signIns }: Profile) {
	return `${name}.${signIns[0]?.id ?? ""}`;
}

export function otherAccount<M>(h: Html.H<M>, { email, signIns }: Profile) {
	const [, left] = pageAddress().hash.split(".");
	return (
		left !== undefined
		&& left !== ""
		&& !signIns.some(({ id }) => id === left)
		&& h.p
			.class("kit-error")
			.attr("role", "alert")
			.children(`You signed in to another account: ${email}. To go on with yours, sign out and choose the account that you came with.`)
	);
}
