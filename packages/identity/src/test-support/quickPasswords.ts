import { createHash } from "node:crypto";

function quickHash(password: string) {
	return createHash("sha256").update(password).digest("hex");
}

// Better Auth's own hashing takes a tenth of a second for each password, and most stories are about something else.
export const quickPasswords = {
	hash: (password: string) => Promise.resolve(quickHash(password)),
	verify: ({ hash, password }: { readonly hash: string; readonly password: string }) => Promise.resolve(hash === quickHash(password)),
};
