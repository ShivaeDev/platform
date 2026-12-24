import { Link } from "@tanstack/react-router";
import { type CSSProperties, createElement, type ReactNode } from "react";
import type { FailureLayout } from "#client/QueryView.ts";

const page: CSSProperties = {
	alignItems: "center",
	boxSizing: "border-box",
	display: "flex",
	flexDirection: "column",
	gap: "0.75rem",
	justifyContent: "center",
	lineHeight: 1.5,
	minHeight: "40vh",
	padding: "2rem 1.5rem",
	textAlign: "center",
	width: "100%",
};

const title: CSSProperties = { fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.25, margin: 0, maxWidth: "28rem" };

const text: CSSProperties = { margin: 0, maxWidth: "28rem", overflowWrap: "anywhere" };

// An app without these theme colours, or with ones that are no CSS colour by themselves, gets an outlined button in the page's own text colour.
// The focus outline stays the app's or the browser's.
const button: CSSProperties = {
	backgroundColor: "var(--primary, transparent)",
	borderColor: "var(--primary, currentColor)",
	borderRadius: "0.5rem",
	borderStyle: "solid",
	borderWidth: 1,
	color: "var(--primary-foreground, inherit)",
	display: "block",
	fontFamily: "inherit",
	fontSize: "1rem",
	fontWeight: 600,
	lineHeight: 1.5,
	margin: "1.25rem auto 0",
	minHeight: "2.75rem",
	outlineOffset: 2,
	padding: "0.5rem 1.5rem",
};

// Inline styles, because an app's stylesheet does not read this package's classes.
export function FailureScreen({ action, heading, message, retry, retrying }: Omit<FailureLayout, "error">): ReactNode {
	const again =
		retry === undefined
			? undefined
			: createElement(
					"button",
					{
						disabled: retrying,
						onClick: retry,
						style: { ...button, cursor: retrying ? "default" : "pointer", opacity: retrying ? 0.6 : 1 },
						type: "button",
					},
					action,
				);
	return createElement(
		"div",
		{ style: page },
		heading === undefined ? null : createElement("h1", { style: title }, heading),
		createElement("p", { role: "alert", style: text }, message, again && " ", again),
	);
}

export function NotFoundScreen(): ReactNode {
	return createElement(
		"div",
		{ style: page },
		createElement("h1", { style: title }, "Page not found"),
		createElement("p", { style: text }, "The address may be old, or your account cannot open this page."),
		createElement(Link, { style: { ...button, textDecoration: "none" }, to: "/" }, "Go to the start page"),
	);
}
