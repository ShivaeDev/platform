import { Link, useSearch } from "@tanstack/react-router";
import { useInvited } from "#client/useInvited.ts";
import { SignInPage } from "#test/notes/SignInPage.tsx";

export function SignUpPage() {
	const { returnTo } = useSearch({ strict: false });
	const invited = useInvited();
	return (
		<SignInPage
			heading={invited ? "You are invited" : "Create an account"}
			other={(typedEmail) => (
				<Link search={{ returnTo }} state={{ typedEmail }} to="/sign-in">
					Already have an account
				</Link>
			)}
		/>
	);
}
