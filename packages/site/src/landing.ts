import { createElement, type ReactNode } from "react";
import { useScene } from "#useScene.ts";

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
	readonly title: ReactNode;
}

export function Opening({ actions, className, picture, title }: OpeningProps) {
	return createElement(
		"section",
		{ className, "data-site": "opening" },
		createElement("h1", null, title),
		createElement("div", { "data-site": "picture" }, picture),
		createElement("div", { "data-site": "actions" }, actions),
	);
}

interface SceneProps {
	readonly className?: string;
	readonly picture: ReactNode;
	readonly title?: ReactNode;
}

export function Scene({ className, picture, title }: SceneProps) {
	const [ref, state] = useScene();
	return createElement(
		"section",
		{ className, "data-scene": state, "data-site": "scene", ref },
		title === undefined ? null : createElement("h2", null, title),
		createElement("div", { "data-site": "picture" }, picture),
	);
}
