import { useEffect, useRef } from "react";
import type { DirectoryUser } from "@shivaedev/identity/users.ts";

export function UserDeletion({
	selected,
	pending,
	onCancel,
	onConfirm,
}: {
	readonly selected: typeof DirectoryUser.Type | undefined;
	readonly pending: boolean;
	readonly onCancel: () => void;
	readonly onConfirm: (input: { readonly userId: string }) => void;
}) {
	const confirmationRef = useRef<HTMLFieldSetElement>(null);
	useEffect(() => {
		if (selected !== undefined) {
			confirmationRef.current?.focus();
		}
	}, [selected]);
	if (selected === undefined) {
		return null;
	}
	return (
		<fieldset
			aria-label="Confirm user deletion"
			className="min-w-0 space-y-3 rounded-md border p-4 wrap-anywhere"
			ref={confirmationRef}
			tabIndex={-1}
		>
			<p>{`Delete ${selected.email}? Their data is erased and they are signed out everywhere.`}</p>
			<div className="flex flex-wrap gap-3">
				<button className="rounded-md border px-3 py-2" disabled={pending} onClick={onCancel} type="button">
					Cancel
				</button>
				<button className="rounded-md border px-3 py-2" disabled={pending} onClick={() => onConfirm({ userId: selected.id })} type="button">
					{pending ? "Deleting…" : "Confirm delete"}
				</button>
			</div>
		</fieldset>
	);
}
