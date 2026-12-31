const OTHER = "That did not work. Try again.";
const WORDS = new Map([
	["account_already_linked_to_different_user", "That one already belongs to another account here."],
	["account_not_linked", "This email has an account that was never confirmed. Sign in with your password and confirm it first."],
	["sign_in_refused", "This account has no access here."],
]);

// A provider sends a person whom the server refused back with the reason in the address. Whoever turned back at the provider knows why.
export function refusalWords(error: string | null | undefined) {
	return typeof error === "string" && error !== "access_denied" ? (WORDS.get(error) ?? OTHER) : undefined;
}
