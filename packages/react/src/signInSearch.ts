export interface SignInLocation {
	readonly href: string;
	readonly state?: object | undefined;
}

// useSignOut marks the history entry before its request, so the sign-in page a sign-out reaches offers nothing to return to.
export function signingOut(state: object | null | undefined): boolean {
	return state !== undefined && state !== null && "__platformSignOut" in state && state.__platformSignOut === true;
}

export function signInSearch(location: SignInLocation): { readonly returnTo?: string } {
	return signingOut(location.state) ? {} : { returnTo: location.href };
}
