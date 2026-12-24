import { Cause, Option, Predicate } from "effect";
import { useState } from "react";
import { type ActionState, useAction } from "#client/resultState.ts";
import { useAuth } from "#client/useAuth.ts";
import { TextField } from "#test/notes/TextField.tsx";

function refusal({ cause, pending }: ActionState<string, unknown, unknown>) {
	const error = pending ? undefined : Option.getOrUndefined(Option.map(cause, Cause.squash));
	return Predicate.isError(error) ? error.message : "";
}

export function SignInPage({ heading }: { readonly heading: string }) {
	const [name, setName] = useState("");
	const action = useAction(useAuth().signIn);
	return (
		<main>
			<h1>{heading}</h1>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					action.dispatch(name);
				}}
			>
				<TextField error={undefined} label="Name" onBlur={() => undefined} onChange={setName} value={name} />
				<button type="submit">Sign in</button>
			</form>
			<output aria-label="Sign-in">{refusal(action)}</output>
		</main>
	);
}
