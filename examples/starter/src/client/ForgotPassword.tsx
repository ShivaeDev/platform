import { Link } from "@tanstack/react-router";
import { Option } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import type { AuthActions } from "#client/adapters/auth.ts";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";

export function ForgotPassword({ auth }: { readonly auth: AuthActions }) {
	return (
		<main className="mx-auto w-full max-w-md space-y-6 px-4 py-12">
			<h1 className="text-3xl font-semibold">Forgot your password?</h1>
			<ResetLinkRequest auth={auth} />
			<Link className="inline-block text-sm underline" to="/sign-in">
				Back to sign in
			</Link>
		</main>
	);
}

function ResetLinkRequest({ auth }: { readonly auth: AuthActions }) {
	const request = useCreate(auth.requestPasswordReset, { initialValues: { email: "" } });
	const email = useField(request.form, "email");
	if (Option.isSome(request.created)) {
		return <p role="status">If an account uses that email, a link to choose a new password is on its way. It works for one hour.</p>;
	}
	return (
		<form
			className="space-y-4"
			onSubmit={(event) => {
				event.preventDefault();
				request.save();
			}}
		>
			<TextField autoComplete="email" field={email} label="Email" required type="email" />
			<Button disabled={request.saving} type="submit">
				{request.saving ? "Please wait…" : "Send reset link"}
			</Button>
		</form>
	);
}
