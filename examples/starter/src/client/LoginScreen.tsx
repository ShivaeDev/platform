import { Link } from "@tanstack/react-router";
import { Redacted } from "effect";
import { type ReactNode, useState } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { SignInWays } from "@shivaedev/react/client/SignInWays.ts";
import type { SaveState } from "@shivaedev/react/client/saveState.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";
import { useInvited } from "@shivaedev/react/client/useInvited.ts";
import { useTypedEmail } from "@shivaedev/react/client/useTypedEmail.ts";
import { AuthPage } from "#client/AuthPage.tsx";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";

export type LoginMode = "sign-in" | "sign-up";

interface LoginProps {
	readonly onAuthenticated: () => void;
	readonly returnTo?: string | undefined;
}

interface LoginFormProps extends LoginProps {
	readonly onSwitch: (typedEmail: string) => void;
	readonly typedEmail: string;
}

export function LoginScreen({ initialMode = "sign-in", ...props }: LoginProps & { readonly initialMode?: LoginMode }) {
	const [mode, setMode] = useState<LoginMode>(initialMode);
	const [typedEmail, setTypedEmail] = useState(useTypedEmail());
	const Form = mode === "sign-in" ? SignIn : SignUp;
	return (
		<Form
			{...props}
			onSwitch={(email) => {
				setTypedEmail(email);
				setMode(mode === "sign-in" ? "sign-up" : "sign-in");
			}}
			typedEmail={typedEmail}
		/>
	);
}

function SignIn({ onAuthenticated, onSwitch, returnTo, typedEmail }: LoginFormProps) {
	const signIn = useCreate(useAuth().signIn, {
		failures: { BadRequest: ({ field, message }) => ({ field: field === "email" ? "email" : "password", message }) },
		initialValues: { email: typedEmail, password: Redacted.make("") },
		onSuccess: onAuthenticated,
	});
	const email = useField(signIn.form, "email");
	const password = useField(signIn.form, "password");
	return (
		<LoginLayout
			onSubmit={signIn.save}
			onSwitch={() => onSwitch(email.value)}
			returnTo={returnTo}
			saving={signIn.saving}
			submitLabel="Sign in"
			switchLabel="Create an account"
			title="Sign in"
		>
			<TextField autoComplete="email" field={email} label="Email" required type="email" />
			<TextField autoComplete="current-password" field={password} label="Password" required type="password" />
			<Link className="block w-fit text-sm underline" state={{ typedEmail: email.value }} to="/forgot-password">
				Forgot your password?
			</Link>
		</LoginLayout>
	);
}

function SignUp({ onAuthenticated, onSwitch, returnTo, typedEmail }: LoginFormProps) {
	const signUp = useCreate(useAuth().signUp, {
		fixed: { "callbackURL": returnTo ?? "/" },
		initialValues: { email: typedEmail, name: "", password: Redacted.make("") },
		onSuccess: onAuthenticated,
	});
	const name = useField(signUp.form, "name");
	const email = useField(signUp.form, "email");
	const password = useField(signUp.form, "password");
	return (
		<LoginLayout
			onSubmit={signUp.save}
			onSwitch={() => onSwitch(email.value)}
			returnTo={returnTo}
			saving={signUp.saving}
			submitLabel="Create account"
			switchLabel="Use an existing account"
			title="Create an account"
		>
			<TextField autoComplete="name" field={name} label="Name" required />
			<TextField autoComplete="email" field={email} label="Email" required type="email" />
			<TextField autoComplete="new-password" field={password} label="Password" required type="password" />
		</LoginLayout>
	);
}

interface LoginLayoutProps {
	readonly children: ReactNode;
	readonly onSubmit: SaveState<unknown>["save"];
	readonly onSwitch: () => void;
	readonly returnTo: string | undefined;
	readonly saving: boolean;
	readonly submitLabel: string;
	readonly switchLabel: string;
	readonly title: string;
}

function LoginLayout({ children, onSubmit, onSwitch, returnTo, saving, submitLabel, switchLabel, title }: LoginLayoutProps) {
	const buttonLabel = saving ? "Please wait…" : submitLabel;
	return (
		<AuthPage title={title}>
			<Invited />
			<form className="space-y-4" onSubmit={onSubmit}>
				{children}
				<Button className="w-full" disabled={saving} type="submit">
					{buttonLabel}
				</Button>
			</form>
			<SignInWays returnTo={returnTo} />
			<Button disabled={saving} onClick={onSwitch} variant="outline">
				{switchLabel}
			</Button>
		</AuthPage>
	);
}

function Invited() {
	if (!useInvited()) {
		return null;
	}
	return <p>You followed an invitation. Sign in or create an account to see it.</p>;
}
