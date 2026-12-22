import { createElement, type ReactNode } from "react";
import type { FailureLayout } from "#client/QueryView.ts";

export function FailureMessage({ message, retry, retrying }: Omit<FailureLayout, "error" | "heading">): ReactNode {
	if (retry === undefined) {
		return createElement("p", { role: "alert" }, message);
	}
	return createElement(
		"p",
		{ role: "alert" },
		message,
		" ",
		createElement("button", { disabled: retrying, onClick: retry, type: "button" }, "Retry"),
	);
}
