// Better Auth's freshAge in seconds, a day unless the app sets another. Zero turns the question off, as it does in Better Auth.
export function recentSignIn(signedInAt: Date, freshAge: number, now: number): boolean {
	return freshAge === 0 || now - signedInAt.getTime() < freshAge * 1000;
}
