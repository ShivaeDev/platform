import { Link, useSearch } from "@tanstack/react-router";
import { SignInPage } from "#test/notes/SignInPage.tsx";

export function SignUpPage() {
	const { returnTo } = useSearch({ strict: false });
	return (
		<>
			<SignInPage heading={returnTo?.startsWith("/join/") ? "You are invited" : "Create an account"} />
			<Link search={{ returnTo }} to="/sign-in">
				Already have an account
			</Link>
		</>
	);
}
