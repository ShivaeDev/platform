import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useId, useState } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { ActionFailure } from "#client/ActionFailure.tsx";
import type { AuthActions } from "#client/adapters/auth.ts";
import { Button } from "#client/ui/button.tsx";
import { Input } from "#client/ui/input.tsx";

interface ResetPasswordProps {
	readonly auth: AuthActions;
	readonly token: string;
}

export function ResetPassword({ auth, token }: ResetPasswordProps) {
	return (
		<main className="mx-auto w-full max-w-md space-y-6 px-4 py-12">
			<h1 className="text-3xl font-semibold">Reset password</h1>
			<NewPassword auth={auth} token={token} />
		</main>
	);
}

function NewPassword({ auth, token }: ResetPasswordProps) {
	const id = useId();
	const [newPassword, setNewPassword] = useState("");
	const action = useAction(auth.resetPassword);
	if (AsyncResult.isSuccess(action.result) && !action.pending) {
		return (
			<p role="status">
				Password changed. <a href="/sign-in">Sign in</a>
			</p>
		);
	}
	return (
		<form
			className="space-y-4"
			onSubmit={(event) => {
				event.preventDefault();
				action.dispatch({ newPassword, token });
			}}
		>
			<label htmlFor={id}>New password</label>
			<Input
				autoComplete="new-password"
				id={id}
				minLength={8}
				onChange={(event) => setNewPassword(event.target.value)}
				required
				type="password"
				value={newPassword}
			/>
			<ActionFailure action={action} message="Could not reset password. Request a new link and try again." />
			<Button disabled={action.pending} type="submit">
				{action.pending ? "Please wait…" : "Change password"}
			</Button>
		</form>
	);
}
