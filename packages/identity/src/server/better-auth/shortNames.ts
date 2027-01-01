import type { BetterAuthOptions } from "better-auth";

const MOST_CHARACTERS = 100;

function shortened(user: { readonly name?: string | undefined }) {
	return Promise.resolve(user.name === undefined ? undefined : { data: { name: user.name.trim().slice(0, MOST_CHARACTERS) } });
}

// A name stands in every list that the person shares, so an endless one would slow everybody else. A provider's name must not stop a sign-in, so it is cut.
export const shortNames = {
	user: { create: { before: shortened }, update: { before: shortened } },
} satisfies BetterAuthOptions["databaseHooks"];
