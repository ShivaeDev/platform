import { Link } from "@tanstack/react-router";
import { Option, Redacted } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import type { AuthActions } from "#client/adapters/auth.ts";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";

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
	const reset = useCreate(auth.resetPassword, {
		failures: { PreconditionFailed: "silent" },
		fixed: { token },
		initialValues: { newPassword: Redacted.make("") },
	});
	const newPassword = useField(reset.form, "newPassword");
	if (Option.isSome(reset.created)) {
		return (
			<p role="status">
				Password changed. <Link to="/sign-in">Sign in</Link>
			</p>
		);
	}
	if (token === "" || Option.exists(reset.failure, ({ _tag }) => _tag === "PreconditionFailed")) {
		return (
			<div className="space-y-4">
				<p role="alert">This link has expired, was already used or is incomplete.</p>
				<Link className="inline-block text-sm underline" to="/forgot-password">
					Send a new link
				</Link>
			</div>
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
			<TextField autoComplete="new-password" field={newPassword} label="New password" required type="password" />
			<Button disabled={reset.saving} type="submit">
				{reset.saving ? "Please wait…" : "Change password"}
			</Button>
		</form>
	);
}
