import { useField } from "@shivaedev/form/react.ts";
import { NameFields } from "#client/account/accountFields.ts";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetField } from "#client/account/SheetField.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { useCreate } from "#client/create.ts";
import type { SessionAuth } from "#client/module.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";

interface NameSheetProps {
	readonly change: NonNullable<SessionAuth["changeName"]>;
	readonly name: string;
	readonly onClose: () => void;
}

export function NameSheet({ change, name, onClose }: NameSheetProps) {
	// The session carries the name that the menu shows.
	const recheck = useSessionRecheck();
	const attempt = useCreate(change, {
		fields: NameFields,
		initialValues: { name },
		onSuccess: () => {
			recheck();
			onClose();
		},
		silent: true,
	});
	const field = useField(attempt.form, "name");
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet onClose={handleClose} title="Change name">
			<SheetForm attempt={attempt} label="Save name" savingLabel="Saving…">
				<SheetField autoComplete="name" field={field} label="Name" type="text" />
			</SheetForm>
		</Sheet>
	);
}
