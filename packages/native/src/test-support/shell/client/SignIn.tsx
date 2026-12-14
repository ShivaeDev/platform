import { Link } from "@tanstack/react-router";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useEffect } from "react";
import type { RegisteredAuth } from "@shivaedev/react/client/module.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useSessionRecheck } from "@shivaedev/react/client/sessionBoundary.ts";

export function SignIn({ auth }: { readonly auth: RegisteredAuth }) {
	const recheck = useSessionRecheck();
	const signIn = useAction(auth.signIn);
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
					signIn.dispatch({ email: String(fields.get("email")), password: String(fields.get("password")) });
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
			<Link to="/about">What is Notes?</Link>
		</main>
	);
}
