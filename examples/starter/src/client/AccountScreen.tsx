import { Link } from "@tanstack/react-router";
import { Redacted } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { useLeaveSession } from "@shivaedev/react/client/adapters/useSignOut.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useSessionRecheck } from "@shivaedev/react/client/sessionBoundary.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import type { AuthActions } from "#client/adapters/auth.ts";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";
import { Card, CardContent } from "#client/ui/card.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "#client/ui/dialog.tsx";

export function AccountScreen({ auth }: { readonly auth: AuthActions }) {
	return (
		<main className="mx-auto w-full max-w-2xl space-y-8 px-4 py-12 sm:px-6">
			<header className="space-y-2">
				<h1 className="text-3xl font-semibold tracking-tight">Your account</h1>
				<Link className="inline-block text-sm underline" to="/">
					Back to the app
				</Link>
			</header>
			<section aria-label="Change password">
				<Card>
					<CardContent className="space-y-3">
						<h2 className="text-lg font-semibold">Change password</h2>
						<ChangePassword auth={auth} />
					</CardContent>
				</Card>
			</section>
			<section aria-label="Delete account">
				<Card>
					<CardContent className="space-y-3">
						<h2 className="text-lg font-semibold">Delete account</h2>
						<p className="text-muted-foreground text-sm">Your account and everything you saved are removed for good.</p>
						<DeleteAccount />
					</CardContent>
				</Card>
			</section>
		</main>
	);
}

function ChangePassword({ auth }: { readonly auth: AuthActions }) {
	const change = useCreate(auth.changePassword, {
		initialValues: { currentPassword: Redacted.make(""), newPassword: Redacted.make("") },
		notices: { onSuccess: () => ({ expiresIn: "5 seconds", message: "Password changed. Your other devices are signed out." }) },
	});
	const currentPassword = useField(change.form, "currentPassword");
	const newPassword = useField(change.form, "newPassword");
	return (
		<form
			className="space-y-4"
			onSubmit={(event) => {
				event.preventDefault();
				change.save();
			}}
		>
			<TextField autoComplete="current-password" field={currentPassword} label="Current password" required type="password" />
			<TextField autoComplete="new-password" field={newPassword} label="New password" required type="password" />
			<Button disabled={change.saving} type="submit">
				{change.saving ? "Please wait…" : "Change password"}
			</Button>
		</form>
	);
}

function DeleteAccount() {
	const account = useClient(Account);
	const leaving = useLeaveSession();
	// The server ends the session during the deletion, so a session check can find it gone before the request answers; marking first lands either way on the marketing home, as a sign-out does.
	const deletion = useCreate(
		{ ...account.delete, run: (input: { readonly password: Redacted.Redacted }) => leaving(account.delete.run(input)) },
		{ initialValues: { password: Redacted.make("") }, onSuccess: useSessionRecheck() },
	);
	const password = useField(deletion.form, "password");
	return (
		<Dialog onOpenChange={deletion.revert}>
			<DialogTrigger render={<Button variant="destructive" />}>Delete account</DialogTrigger>
			<DialogContent>
				<form
					className="space-y-4"
					onSubmit={(event) => {
						event.preventDefault();
						deletion.save();
					}}
				>
					<DialogHeader>
						<DialogTitle>Delete your account?</DialogTitle>
						<DialogDescription>Enter your password to confirm. This cannot be undone.</DialogDescription>
					</DialogHeader>
					<TextField autoComplete="current-password" field={password} label="Password" type="password" />
					<DialogFooter>
						<Button disabled={deletion.saving} type="submit" variant="destructive">
							{deletion.saving ? "Deleting…" : "Delete my account"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
