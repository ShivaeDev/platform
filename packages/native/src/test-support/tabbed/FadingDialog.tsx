import { useState } from "react";

// Closing starts a fade, at whose end the dialog is still in the page.
export function FadingDialog() {
	const [shown, setShown] = useState(false);
	const [fading, setFading] = useState(false);
	function handleClose() {
		setFading(true);
	}
	const dialog = (
		<div aria-label="Filter the notes" data-fading={fading || undefined} role="dialog" style={{ opacity: fading ? 0 : 1 }}>
			<button onClick={handleClose} type="button">
				Done
			</button>
		</div>
	);
	const drawn = shown ? dialog : null;
	return (
		<>
			<button onClick={() => setShown(true)} type="button">
				Filter
			</button>
			{drawn}
		</>
	);
}
