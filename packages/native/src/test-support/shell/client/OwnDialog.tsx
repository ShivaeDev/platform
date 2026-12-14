import { useEffect, useState } from "react";

// How the dialogs of an application differ for the back gesture: what they tell assistive technology, how they hide and whether Escape closes them.
export interface OwnDialogProps {
	readonly button: string;
	readonly closed?: "display" | "opacity" | "visibility";
	readonly ignoresEscape?: boolean;
	readonly label: string;
	readonly role: "alertdialog" | "dialog";
}

const CLOSED = { display: { display: "none" }, opacity: { opacity: 0 }, visibility: { visibility: "hidden" } } as const;

export function OwnDialog({ button, closed, ignoresEscape = false, label, role }: OwnDialogProps) {
	const [open, setOpen] = useState(false);
	useEffect(() => {
		function handleKey(event: KeyboardEvent) {
			if (event.key === "Escape" && !ignoresEscape) {
				setOpen(false);
			}
		}
		document.addEventListener("keydown", handleKey);
		return () => document.removeEventListener("keydown", handleKey);
	}, [ignoresEscape]);
	const props = { "aria-label": label, "data-open": open, style: open || closed === undefined ? {} : CLOSED[closed] };
	const drawn = role === "dialog" ? <div {...props} role="dialog" /> : <div {...props} role="alertdialog" />;
	const dialog = open || closed !== undefined ? drawn : null;
	return (
		<>
			<button onClick={() => setOpen(true)} type="button">
				{button}
			</button>
			{dialog}
		</>
	);
}
