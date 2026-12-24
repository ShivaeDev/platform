import { Redacted } from "effect";
import type { ReactNode } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { EmailProof, PasswordProof } from "#client/account/fields.ts";
import type { Profile } from "#client/account/ProfileRows.tsx";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetField } from "#client/account/SheetField.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { useLeaveSession } from "#client/adapters/useSignOut.ts";
import { useCreate } from "#client/create.ts";
import type { SaveState } from "#client/saveState.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";
import { useClient } from "#client/useClient.ts";

const DELETED = { notice: { message: "Your account and everything in it is deleted." } };

interface DeleteSheetProps {
	readonly children: ReactNode;
	readonly onClose: () => void;
}

export function DeleteSheet({ profile, ...props }: DeleteSheetProps & { readonly profile: Profile }) {
	if (profile.hasPassword) {
		return <ByPassword {...props} />;
	}
	return <ByEmail {...props} ownEmail={profile.email} />;
}

// The server ends the session during the deletion, so a session check can find it gone before the request answers. Marking first
// lands on the signed-out page either way, as a sign-out does.
function useDeletion() {
	const account = useClient(Account);
	const leaving = useLeaveSession();
	return { ...account.delete, run: (proof: Parameters<typeof account.delete.run>[0]) => leaving(account.delete.run(proof), DELETED) };
}

function ByPassword({ children, onClose }: DeleteSheetProps) {
	const attempt = useCreate(useDeletion(), {
		fields: PasswordProof,
		initialValues: { password: Redacted.make("") },
		onSuccess: useSessionRecheck(),
		silent: true,
	});
	const password = useField(attempt.form, "password");
	return (
		<Asking attempt={attempt} consequence={children} onClose={onClose}>
			<SheetField autoComplete="current-password" field={password} label="Password" type="password" />
		</Asking>
	);
}

function ByEmail({ children, onClose, ownEmail }: DeleteSheetProps & { readonly ownEmail: string }) {
	const attempt = useCreate(useDeletion(), {
		fields: EmailProof,
		initialValues: { email: "" },
		onSuccess: useSessionRecheck(),
		silent: true,
	});
	const email = useField(attempt.form, "email");
	return (
		<Asking attempt={attempt} consequence={children} onClose={onClose}>
			<SheetField autoComplete="email" field={email} label={`Enter ${ownEmail}`} type="email" />
		</Asking>
	);
}

interface AskingProps extends DeleteSheetProps {
	readonly attempt: Pick<SaveState<unknown>, "cause" | "revert" | "save" | "saving">;
	readonly consequence: ReactNode;
}

function Asking({ attempt, children, consequence, onClose }: AskingProps) {
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet description={consequence} onClose={handleClose} title="Delete your account">
			<SheetForm attempt={attempt} label="Delete for good" look="destructive" savingLabel="Deleting…">
				{children}
			</SheetForm>
			<button className="mt-2 min-h-11 w-full cursor-pointer rounded-md px-4 font-medium" onClick={handleClose} type="button">
				Keep my account
			</button>
		</Sheet>
	);
}
