import { useEffect, useState } from "react";

const CLOSED = {
	display: { style: { display: "none" } },
	inert: { inert: true, style: { transform: "translateY(100%)" } },
	opacity: { style: { opacity: 0 } },
	visibility: { style: { visibility: "hidden" } },
} as const;

// How the dialogs of an application differ for the back gesture: what they tell assistive technology, how they hide and whether Escape closes them.
export interface OwnDialogProps {
	readonly button: string;
	readonly closed?: keyof typeof CLOSED;
	readonly ignoresEscape?: boolean;
	readonly label: string;
	readonly role: "alertdialog" | "dialog";
}

interface DialogProps extends Pick<OwnDialogProps, "label" | "role"> {
	readonly closed: OwnDialogProps["closed"] | undefined;
	readonly open: boolean;
}

function Dialog({ closed, label, open, role }: DialogProps) {
	if (!open && closed === undefined) {
		return null;
	}
	const props = { "aria-label": label, "data-open": open, ...(open || closed === undefined ? {} : CLOSED[closed]) };
	if (role === "dialog") {
		return <div {...props} role="dialog" />;
	}
	return <div {...props} role="alertdialog" />;
}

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
	return (
		<>
			<button onClick={() => setOpen(true)} type="button">
				{button}
			</button>
			<Dialog closed={closed} label={label} open={open} role={role} />
		</>
	);
}
