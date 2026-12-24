import { useEffect, useId, useRef } from "react";
import { FeedbackForm } from "#client/FeedbackForm.tsx";

export function FeedbackDialog({ onClose, open }: { readonly onClose: () => void; readonly open: boolean }) {
	if (!open) {
		return null;
	}
	return <OpenDialog onClose={onClose} />;
}

function OpenDialog({ onClose }: { readonly onClose: () => void }) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	useEffect(() => {
		const dialog = dialogRef.current;
		dialog?.showModal();
		return () => dialog?.close();
	}, []);
	return (
		<dialog
			aria-labelledby={titleId}
			className="bg-background text-foreground m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border p-5 backdrop:bg-black/60"
			onClose={onClose}
			ref={dialogRef}
		>
			<div className="mb-4 flex items-center justify-between gap-3">
				<h2 className="text-lg font-semibold" id={titleId}>
					Send feedback
				</h2>
				<button className="text-muted-foreground min-h-11 px-2" onClick={onClose} type="button">
					Close
				</button>
			</div>
			<FeedbackForm label="What works, what gets in the way, what is missing?" />
		</dialog>
	);
}
