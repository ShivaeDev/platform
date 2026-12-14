import { useEffect, useState } from "react";

// Like Radix, it hides the open dialog from screen readers while the menu inside it is open, and Escape closes the upper of the two.
export function DialogWithMenu() {
	const [open, setOpen] = useState<readonly ("dialog" | "menu")[]>([]);
	useEffect(() => {
		function handleKey(event: KeyboardEvent) {
			if (event.key === "Escape") {
				setOpen((all) => all.slice(0, -1));
			}
		}
		document.addEventListener("keydown", handleKey);
		return () => document.removeEventListener("keydown", handleKey);
	}, []);
	const hidden = open.includes("menu") ? { "aria-hidden": true } : {};
	const dialog = (
		<div aria-label="Move the note" data-open={true} role="dialog" {...hidden}>
			<button onClick={() => setOpen(["dialog", "menu"])} type="button">
				Choose a list
			</button>
		</div>
	);
	const menu = <div aria-label="Lists" data-open={true} role="menu" />;
	const drawnDialog = open.includes("dialog") ? dialog : null;
	const drawnMenu = open.includes("menu") ? menu : null;
	return (
		<>
			<button onClick={() => setOpen(["dialog"])} type="button">
				Move
			</button>
			{drawnDialog}
			{drawnMenu}
		</>
	);
}
