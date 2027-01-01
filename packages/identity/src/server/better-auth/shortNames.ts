import type { BetterAuthOptions } from "better-auth";

const MOST_CHARACTERS = 100;

function shortened({ name }: { readonly name?: string | undefined }) {
	return Promise.resolve(
		name === undefined
			? undefined
			: {
					data: {
						name: name
							.replaceAll(/\p{Cc}+/gu, " ")
							.trim()
							.slice(0, MOST_CHARACTERS),
					},
				},
	);
}

// A name stands in lists and mails that others read, where an endless one or one with line breaks does harm. A provider's name must not stop a sign-in, so
// it is repaired and not refused.
export const shortNames = {
	user: { create: { before: shortened }, update: { before: shortened } },
} satisfies BetterAuthOptions["databaseHooks"];
