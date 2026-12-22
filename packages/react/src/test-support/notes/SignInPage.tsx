import { useState } from "react";
import { useAction } from "#client/resultState.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { TextField } from "#test/notes/TextField.tsx";

export function SignInPage({ signIn }: { readonly signIn: BrowserAuth["signIn"] }) {
	const [name, setName] = useState("");
	const action = useAction(signIn);
	return (
		<main>
			<h1>Sign in</h1>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					action.dispatch(name);
				}}
			>
				<TextField error={undefined} label="Name" onBlur={() => undefined} onChange={setName} value={name} />
				<button type="submit">Sign in</button>
			</form>
		</main>
	);
}
