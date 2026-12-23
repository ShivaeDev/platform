import { Option, Redacted } from "effect";
import { useId } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import type { AuthActions } from "#client/adapters/auth.ts";
import { FieldError } from "#client/FieldError.tsx";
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
	const errorId = useId();
	const reset = useCreate(auth.resetPassword, { fixed: { token }, initialValues: { newPassword: Redacted.make("") } });
	const newPassword = useField(reset.form, "newPassword");
	if (Option.isSome(reset.created)) {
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
				reset.save();
			}}
		>
			<label htmlFor={id}>New password</label>
			<Input
				aria-describedby={newPassword.error ? errorId : undefined}
				aria-invalid={Boolean(newPassword.error)}
				autoComplete="new-password"
				id={id}
				onBlur={newPassword.onBlur}
				onChange={(event) => newPassword.onChange(event.target.value)}
				required
				type="password"
				value={newPassword.value}
			/>
			<FieldError error={newPassword.error} id={errorId} />
			<Button disabled={reset.saving} type="submit">
				{reset.saving ? "Please wait…" : "Change password"}
			</Button>
		</form>
	);
}
