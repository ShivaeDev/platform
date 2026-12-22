// Xcode fills these in while it signs, and the archive stays unsigned.
export function signedEntitlements(text: string, team: string): string {
	return text.replaceAll("$(AppIdentifierPrefix)", `${team}.`).replaceAll("$(APS_ENVIRONMENT)", "production");
}
