import { NoFields } from "#client/account/fields.ts";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { useCreate } from "#client/create.ts";
import type { SessionAuth } from "#client/module.ts";

interface SetPasswordSheetProps {
	readonly email: string;
	readonly onClose: () => void;
	readonly request: NonNullable<SessionAuth["requestPasswordReset"]>;
}

export function SetPasswordSheet({ email, onClose, request }: SetPasswordSheetProps) {
	const attempt = useCreate(request, {
		fields: NoFields,
		fixed: { email },
		initialValues: {},
		notices: { onSuccess: () => ({ message: `We sent a link to ${email}. Open it to choose your password.` }) },
		onSuccess: onClose,
		silent: true,
	});
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet
			description={`We send a link to ${email}. You choose the password there. Then you are signed out everywhere and sign in again.`}
			onClose={handleClose}
			title="Set a password"
		>
			<SheetForm attempt={attempt} label="Send link" savingLabel="Sending…" />
		</Sheet>
	);
}
