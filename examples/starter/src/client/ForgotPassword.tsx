import { Link } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";
import { useTypedEmail } from "@shivaedev/react/client/useTypedEmail.ts";
import { AuthPage } from "#client/AuthPage.tsx";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";

export function ForgotPassword() {
	const typedEmail = useTypedEmail();
	const [sentTo, setSentTo] = useState<string>();
	if (sentTo === undefined) {
		return <ResetLinkRequest onSent={setSentTo} typedEmail={typedEmail} />;
	}
	return (
		<ForgotPasswordPage email={sentTo}>
			<p role="status">If an account uses that email, a link to choose a new password is on its way. It works for one hour.</p>
		</ForgotPasswordPage>
	);
}

function ForgotPasswordPage({ children, email }: { readonly children: ReactNode; readonly email: string }) {
	return (
		<AuthPage title="Forgot your password?">
			{children}
			<Link className="inline-block text-sm underline" state={{ typedEmail: email }} to="/sign-in">
				Back to sign in
			</Link>
		</AuthPage>
	);
}

function ResetLinkRequest({ onSent, typedEmail }: { readonly onSent: (email: string) => void; readonly typedEmail: string }) {
	const request = useCreate(useAuth().requestPasswordReset, {
		initialValues: { email: typedEmail },
		onSuccess: (_, values) => onSent(values.email),
	});
	const email = useField(request.form, "email");
	return (
		<ForgotPasswordPage email={email.value}>
			<form className="space-y-4" method="post" onSubmit={request.save}>
				<TextField autoComplete="email" field={email} label="Email" required type="email" />
				<Button disabled={request.saving} type="submit">
					{request.saving ? "Please wait…" : "Send reset link"}
				</Button>
			</form>
		</ForgotPasswordPage>
	);
}
