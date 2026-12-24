import { Redacted } from "effect";
import { useState } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { emailFields } from "#client/account/accountFields.ts";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetField } from "#client/account/SheetField.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { usePagePath } from "#client/account/usePagePath.ts";
import { useCreate } from "#client/create.ts";
import type { SessionAuth } from "#client/module.ts";

interface EmailSheetProps {
	readonly change: NonNullable<SessionAuth["changeEmail"]>;
	readonly email: string;
	readonly onClose: () => void;
	readonly onSent: (newEmail: string) => void;
	readonly verified: boolean;
}

function wordsFor(email: string, verified: boolean) {
	return verified
		? { description: `${email} approves the change first, then the new address confirms it.`, label: "Send approval link" }
		: { description: "We'll send a confirmation link to the new address. Your email changes when you open it.", label: "Send confirmation link" };
}

export function EmailSheet({ change, email, onClose, onSent, verified }: EmailSheetProps) {
	const [fields] = useState(() => emailFields(email));
	const attempt = useCreate(change, {
		fields,
		fixed: { "callbackURL": usePagePath() },
		initialValues: { newEmail: "", password: Redacted.make("") },
		onSuccess: (_, sent) => {
			onSent(sent.newEmail);
			onClose();
		},
		silent: true,
	});
	const newEmail = useField(attempt.form, "newEmail");
	const password = useField(attempt.form, "password");
	const { description, label } = wordsFor(email, verified);
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet description={description} onClose={handleClose} title="Change email">
			<SheetForm attempt={attempt} label={label} savingLabel="Sending…">
				<SheetField autoComplete="email" field={newEmail} label="New email" type="email" />
				<SheetField autoComplete="current-password" field={password} label="Current password" type="password" />
			</SheetForm>
		</Sheet>
	);
}
