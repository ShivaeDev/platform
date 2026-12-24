import { Account } from "@shivaedev/identity/generated/Account.ts";
import { NoFields } from "#client/account/fields.ts";
import type { Profile } from "#client/account/ProfileRows.tsx";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { useCreate } from "#client/create.ts";
import { useClient } from "#client/useClient.ts";

interface RemoveWaySheetProps {
	readonly onClose: () => void;
	readonly way: Profile["signIns"][number];
}

export function RemoveWaySheet({ last, ...props }: RemoveWaySheetProps & { readonly last: boolean }) {
	if (last) {
		return (
			<Sheet description="This is your only way to sign in. Add another one before you remove it." onClose={props.onClose} title={props.way.name} />
		);
	}
	return <Removal {...props} />;
}

function Removal({ onClose, way: { email, id, name } }: RemoveWaySheetProps) {
	const attempt = useCreate(useClient(Account).removeSignIn, {
		fields: NoFields,
		fixed: { id },
		initialValues: {},
		onSuccess: onClose,
		silent: true,
	});
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet description={`You can then no longer sign in with ${email ?? name}. Your account stays.`} onClose={handleClose} title={name}>
			<SheetForm attempt={attempt} label={`Remove ${name}`} look="destructive" savingLabel="Removing…" />
		</Sheet>
	);
}
