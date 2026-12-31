import { Redacted } from "effect";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { SignInWays } from "@shivaedev/react/client/SignInWays.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";

export function SignIn() {
	const auth = useAuth();
	const signIn = useAction(auth.signIn);
	return (
		<main>
			<h1>Sign in</h1>
			<form
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					const fields = new FormData(event.currentTarget);
					signIn.dispatch({ email: String(fields.get("email")), password: Redacted.make(String(fields.get("password"))) });
				}}
			>
				<label>
					Email <input name="email" type="email" />
				</label>
				<label>
					Password <input name="password" type="password" />
				</label>
				<button type="submit">Sign in</button>
			</form>
			<SignInWays returnTo="/" />
		</main>
	);
}
