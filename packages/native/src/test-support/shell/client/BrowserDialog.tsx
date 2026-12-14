import { useRef } from "react";

export function BrowserDialog() {
	const dialogRef = useRef<HTMLDialogElement>(null);
	return (
		<>
			<button onClick={() => dialogRef.current?.showModal()} type="button">
				Share
			</button>
			<dialog aria-label="Share your notes" ref={dialogRef} />
		</>
	);
}
