import { createElement, type ReactNode } from "react";

interface Piece {
	readonly children: ReactNode;
	readonly className?: string;
}

export function SiteHeader({ children, className }: Piece) {
	return createElement("header", { className, "data-site": "header" }, children);
}

export function SiteFooter({ children, className }: Piece) {
	return createElement("footer", { className, "data-site": "footer" }, children);
}

interface OpeningProps {
	readonly actions: ReactNode;
	readonly className?: string;
	readonly picture: ReactNode;
	readonly text: ReactNode;
	readonly title: ReactNode;
}

export function Opening({ actions, className, picture, text, title }: OpeningProps) {
	return createElement(
		"section",
		{ className, "data-site": "opening" },
		createElement("h1", null, title),
		createElement("div", { "data-site": "picture" }, picture),
		createElement("p", null, text),
		createElement("div", { "data-site": "actions" }, actions),
	);
}

interface TitledPiece extends Piece {
	readonly title: ReactNode;
}

export function Points({ children, className, title }: TitledPiece) {
	return createElement("section", { className, "data-site": "points" }, createElement("h2", null, title), createElement("ul", null, children));
}

export function Point({ children, picture, title }: { readonly children: ReactNode; readonly picture: ReactNode; readonly title: ReactNode }) {
	return createElement(
		"li",
		null,
		createElement("div", { "aria-hidden": true, "data-site": "picture" }, picture),
		createElement("div", null, createElement("h3", null, title), createElement("p", null, children)),
	);
}

export function Closing({ children, className, title }: TitledPiece) {
	return createElement("section", { className, "data-site": "closing" }, createElement("h2", null, title), createElement("div", null, children));
}
