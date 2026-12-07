import { RegistryContext } from "@effect/atom-react";
import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { useContext, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import type { AuthFailureCode } from "@shivaedev/identity/client/AuthFailureCode.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import type { AuthActions } from "#client/adapters/auth.ts";
import { Button } from "#client/ui/button.tsx";
import { Input } from "#client/ui/input.tsx";

export type LoginMode = "sign-in" | "sign-up";

export function LoginScreen({
	auth,
	initialMode = "sign-in",
	onAuthenticated,
}: {
	readonly auth: AuthActions;
	readonly initialMode?: LoginMode;
	readonly onAuthenticated: () => void;
}) {
	const id = useId();
	const registry = useContext(RegistryContext);
	const [mode, setMode] = useState<LoginMode>(initialMode);
	const [credentials, setCredentials] = useState({ email: "", name: "", password: "" });
	const action = useAction(auth.submit);
	const submittedRef = useRef(false);
	const failure = AsyncResult.error(action.result);
	const authenticated = useEffectEvent(onAuthenticated);
	useEffect(() => {
		if (submittedRef.current && AsyncResult.isSuccess(action.result) && !action.pending) {
			submittedRef.current = false;
			authenticated();
		}
	}, [action.result, action.pending]);
	const submitLabel = mode === "sign-in" ? "Sign in" : "Create account";
	const buttonLabel = action.pending ? "Please wait…" : submitLabel;
	const nameField = mode === "sign-up" && (
		<div className="space-y-2">
			<label htmlFor={`${id}-name`}>Name</label>
			<Input
				autoComplete="name"
				id={`${id}-name`}
				onChange={(event) => setCredentials({ ...credentials, name: event.target.value })}
				required
				value={credentials.name}
			/>
		</div>
	);
	const failureMessage = !action.pending && Option.isSome(failure) && (
		<p className="text-destructive" role="alert">
			{authenticationMessage(failure.value.code)}
		</p>
	);
	return (
		<main className="mx-auto w-full max-w-md space-y-6 px-4 py-12">
			<h1 className="text-3xl font-semibold">{mode === "sign-in" ? "Sign in" : "Create an account"}</h1>
			<p className="text-muted-foreground">Sign in to your app.</p>
			<form
				className="space-y-4"
				onSubmit={(event) => {
					event.preventDefault();
					submittedRef.current = true;
					action.dispatch({ credentials, mode });
				}}
			>
				{nameField}
				<div className="space-y-2">
					<label htmlFor={`${id}-email`}>Email</label>
					<Input
						autoComplete="email"
						id={`${id}-email`}
						onChange={(event) => setCredentials({ ...credentials, email: event.target.value })}
						required
						type="email"
						value={credentials.email}
					/>
				</div>
				<div className="space-y-2">
					<label htmlFor={`${id}-password`}>Password</label>
					<Input
						autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
						id={`${id}-password`}
						minLength={8}
						onChange={(event) => setCredentials({ ...credentials, password: event.target.value })}
						required
						type="password"
						value={credentials.password}
					/>
				</div>
				{failureMessage}
				<Button disabled={action.pending} type="submit">
					{buttonLabel}
				</Button>
			</form>
			<Button
				disabled={action.pending}
				onClick={() => {
					submittedRef.current = false;
					setMode(mode === "sign-in" ? "sign-up" : "sign-in");
					registry.set(auth.submit, Atom.Reset);
				}}
				variant="outline"
			>
				{mode === "sign-in" ? "Create an account" : "Use an existing account"}
			</Button>
		</main>
	);
}

function authenticationMessage(code: AuthFailureCode) {
	switch (code) {
		case "INVALID_EMAIL_OR_PASSWORD":
		case "INVALID_PASSWORD":
			return "Invalid email or password";
		case "USER_ALREADY_EXISTS":
		case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
			return "Email is already registered";
		case "UNKNOWN":
			return "Could not reach authentication. Try again.";
		default:
			return "Authentication failed. Try again.";
	}
}
