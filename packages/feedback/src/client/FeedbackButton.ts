import { type ComponentProps, createElement, Fragment, type ReactNode, useState } from "react";
import { FeedbackDialog } from "#client/FeedbackDialog.tsx";

export function FeedbackButton({ children = "Send feedback", ...props }: Omit<ComponentProps<"button">, "onClick" | "type">): ReactNode {
	const [open, setOpen] = useState(false);
	return createElement(
		Fragment,
		null,
		createElement("button", { ...props, onClick: () => setOpen(true), type: "button" }, children),
		createElement(FeedbackDialog, { onClose: () => setOpen(false), open }),
	);
}
