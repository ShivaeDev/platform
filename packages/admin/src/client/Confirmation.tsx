import { useEffect, useRef } from "react";
import { AdminButton } from "#client/AdminButton.tsx";

export function Confirmation<A>({
	confirm,
	label,
	onCancel,
	onConfirm,
	pending,
	question,
	selected,
}: {
	readonly confirm: string;
	readonly label: string;
	readonly onCancel: () => void;
	readonly onConfirm: (selected: A) => void;
	readonly pending: boolean;
	readonly question: (selected: A) => string;
	readonly selected: A | undefined;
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
		<fieldset aria-label={label} className="min-w-0 space-y-3 rounded-md border p-4 wrap-anywhere" ref={confirmationRef} tabIndex={-1}>
			<p>{question(selected)}</p>
			<div className="flex flex-wrap gap-3">
				<AdminButton disabled={pending} onClick={onCancel}>
					Cancel
				</AdminButton>
				<AdminButton disabled={pending} onClick={() => onConfirm(selected)}>
					{confirm}
				</AdminButton>
			</div>
		</fieldset>
	);
}
