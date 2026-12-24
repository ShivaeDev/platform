import { type ReactNode, useId, useLayoutEffect, useRef } from "react";

interface SheetProps {
	readonly children?: ReactNode;
	readonly description?: ReactNode;
	readonly onClose: () => void;
	readonly title: string;
}

export function Sheet({ children, description, onClose, title }: SheetProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const id = useId();
	// It closes while it is still on the page, so the browser gives the focus back to the row that opened it.
	useLayoutEffect(() => {
		const dialog = dialogRef.current;
		dialog?.showModal();
		// A dialog gives the focus to its first control, which is the way out.
		dialog?.querySelector("input")?.focus();
		return () => dialog?.close();
	}, []);
	return (
		<dialog
			aria-labelledby={id}
			className="bg-background text-foreground m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border p-5 backdrop:bg-black/60"
			onClose={onClose}
			ref={dialogRef}
		>
			<div className="mb-3 flex items-center justify-between gap-3">
				<h2 className="text-lg font-semibold" id={id}>
					{title}
				</h2>
				<button className="text-muted-foreground -mr-2 min-h-11 cursor-pointer px-2" onClick={onClose} type="button">
					Close
				</button>
			</div>
			<Description>{description}</Description>
			{children}
		</dialog>
	);
}

function Description({ children }: { readonly children: ReactNode }) {
	if (children === undefined) {
		return null;
	}
	return <div className="text-muted-foreground mb-4 text-sm">{children}</div>;
}
