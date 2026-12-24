import { Redacted } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { PasswordFields } from "#client/account/accountFields.ts";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetField } from "#client/account/SheetField.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { useCreate } from "#client/create.ts";
import type { SessionAuth } from "#client/module.ts";

interface PasswordSheetProps {
	readonly change: NonNullable<SessionAuth["changePassword"]>;
	readonly onClose: () => void;
}

export function PasswordSheet({ change, onClose }: PasswordSheetProps) {
	const attempt = useCreate(change, {
		fields: PasswordFields,
		initialValues: { currentPassword: Redacted.make(""), newPassword: Redacted.make("") },
		notices: { onSuccess: () => ({ expiresIn: "5 seconds", message: "Password changed. Your other devices are signed out." }) },
		onSuccess: onClose,
		silent: true,
	});
	const currentPassword = useField(attempt.form, "currentPassword");
	const newPassword = useField(attempt.form, "newPassword");
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet description="Changing your password signs you out on your other devices." onClose={handleClose} title="Change password">
			<SheetForm attempt={attempt} label="Change password" savingLabel="Changing…">
				<SheetField autoComplete="current-password" field={currentPassword} label="Current password" type="password" />
				<SheetField autoComplete="new-password" field={newPassword} label="New password" type="password" />
			</SheetForm>
		</Sheet>
	);
}
