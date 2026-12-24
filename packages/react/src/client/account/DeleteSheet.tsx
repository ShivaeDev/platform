import { Redacted } from "effect";
import type { ReactNode } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { DeletionFields } from "#client/account/accountFields.ts";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetField } from "#client/account/SheetField.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { useLeaveSession } from "#client/adapters/useSignOut.ts";
import { useCreate } from "#client/create.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";
import { useClient } from "#client/useClient.ts";

const DELETED = { notice: { message: "Your account and everything in it is deleted." } };

export function DeleteSheet({ children, onClose }: { readonly children: ReactNode; readonly onClose: () => void }) {
	const account = useClient(Account);
	const leaving = useLeaveSession();
	// The server ends the session during the deletion, so a session check can find it gone before the request answers. Marking first
	// lands on the signed-out page either way, as a sign-out does.
	const attempt = useCreate(
		{ ...account.delete, run: (input: { readonly password: Redacted.Redacted }) => leaving(account.delete.run(input), DELETED) },
		{ fields: DeletionFields, initialValues: { password: Redacted.make("") }, onSuccess: useSessionRecheck(), silent: true },
	);
	const password = useField(attempt.form, "password");
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet description={children} onClose={handleClose} title="Delete your account">
			<SheetForm attempt={attempt} label="Delete for good" look="destructive" savingLabel="Deleting…">
				<SheetField autoComplete="current-password" field={password} label="Password" type="password" />
			</SheetForm>
			<button className="mt-2 min-h-11 w-full cursor-pointer rounded-md px-4 font-medium" onClick={handleClose} type="button">
				Keep my account
			</button>
		</Sheet>
	);
}
