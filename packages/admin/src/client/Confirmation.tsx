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
		if (selected === undefined) {
			return undefined;
		}
		const asker = document.activeElement;
		confirmationRef.current?.focus();
		return () => {
			// Another button that asks in between already has the focus.
			if (document.activeElement === document.body && asker instanceof HTMLElement) {
				asker.focus();
			}
		};
	}, [selected]);
	useEffect(() => {
		if (selected === undefined || pending) {
			return undefined;
		}
		function handleKeyDown({ key }: KeyboardEvent) {
			if (key === "Escape") {
				onCancel();
			}
		}
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [onCancel, pending, selected]);
	if (selected === undefined) {
		return null;
	}
	return (
		<fieldset
			aria-label={label}
			className="bg-card sticky bottom-[calc(1rem+var(--safe-bar-bottom,0px))] min-w-0 space-y-4 rounded-lg border p-4 wrap-anywhere shadow-lg"
			ref={confirmationRef}
			tabIndex={-1}
		>
			<p>{question(selected)}</p>
			<div className="flex flex-wrap gap-3">
				<AdminButton disabled={pending} onClick={onCancel}>
					Cancel
				</AdminButton>
				<AdminButton className="bg-primary text-primary-foreground hover:opacity-90" disabled={pending} onClick={() => onConfirm(selected)}>
					{confirm}
				</AdminButton>
			</div>
		</fieldset>
	);
}
