import { createHash } from "node:crypto";

export const CURRENT_PASSWORD = "alice-current-password";
// A precomputed Better Auth hash keeps credential verification real without hashing each story's setup.
export const PASSWORD_HASH =
	"da7da4d4b2032d3db171953d91a26aa7:09ada347bcc8b3af83791aed7eb697747595c424fed117a5e0c7bc9979aee2c651444f6bb887c8eade00aade1f93d6db5ae0b4c0d5e4b08d9296d2d6359ed7ab";

function quickHash(password: string) {
	return createHash("sha256").update(password).digest("hex");
}

// Better Auth's own hashing takes a tenth of a second for each password, and most stories are about something else.
export const quickPasswords = {
	hash: (password: string) => Promise.resolve(quickHash(password)),
	verify: ({ hash, password }: { readonly hash: string; readonly password: string }) => Promise.resolve(hash === quickHash(password)),
};
