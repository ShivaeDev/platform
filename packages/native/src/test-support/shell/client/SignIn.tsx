import { Redacted } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useEffect } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useSessionRecheck } from "@shivaedev/react/client/sessionBoundary.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";

export function SignIn() {
	const recheck = useSessionRecheck();
	const signIn = useAction(useAuth().signIn);
	const signedIn = AsyncResult.isSuccess(signIn.result) && !signIn.pending;
	useEffect(() => {
		if (signedIn) {
			recheck();
		}
	}, [recheck, signedIn]);
	return (
		<main>
			<h1>Sign in</h1>
			<form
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
		</main>
	);
}
