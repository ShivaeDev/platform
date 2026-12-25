import { Link } from "@tanstack/react-router";
import { Option } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";
import { AuthPage } from "#client/AuthPage.tsx";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";

export function ForgotPassword() {
	return (
		<AuthPage title="Forgot your password?">
			<ResetLinkRequest />
			<Link className="inline-block text-sm underline" to="/sign-in">
				Back to sign in
			</Link>
		</AuthPage>
	);
}

function ResetLinkRequest() {
	const request = useCreate(useAuth().requestPasswordReset, { initialValues: { email: "" } });
	const email = useField(request.form, "email");
	if (Option.isSome(request.created)) {
		return <p role="status">If an account uses that email, a link to choose a new password is on its way. It works for one hour.</p>;
	}
	return (
		<form className="space-y-4" onSubmit={request.save}>
			<TextField autoComplete="email" field={email} label="Email" required type="email" />
			<Button disabled={request.saving} type="submit">
				{request.saving ? "Please wait…" : "Send reset link"}
			</Button>
		</form>
	);
}
