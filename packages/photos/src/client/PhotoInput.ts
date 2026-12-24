import { type ChangeEvent, createElement, type ReactNode } from "react";

interface PhotoInputProps {
	readonly children: ReactNode;
	readonly className?: string;
	readonly disabled?: boolean;
	readonly multiple?: boolean;
	readonly onPick: (files: readonly File[]) => void;
}

const hidden = { clipPath: "inset(50%)", height: 1, overflow: "hidden", position: "absolute", whiteSpace: "nowrap", width: 1 } as const;

// A phone offers its camera and its photos, a computer its files.
export function PhotoInput({ children, className, disabled, multiple, onPick }: PhotoInputProps): ReactNode {
	function handleChange({ target }: ChangeEvent<HTMLInputElement>) {
		onPick([...(target.files ?? [])]);
		// Otherwise choosing the same photo again after removing it would change nothing.
		target.value = "";
	}
	return createElement(
		"label",
		{ className },
		children,
		createElement("input", { accept: "image/*", disabled, multiple, onChange: handleChange, style: hidden, type: "file" }),
	);
}
