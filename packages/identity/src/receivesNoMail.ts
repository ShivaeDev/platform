// Guests and accounts of a provider that names no address have one that ends so.
export function receivesNoMail(email: string) {
	return email.endsWith(".invalid");
}
