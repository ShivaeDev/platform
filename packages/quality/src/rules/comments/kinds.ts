import type { SourceComment } from "#rules/comments/scan.ts";
import { SUPPRESSIONS } from "#rules/suppressions/in.ts";

const DIRECTIVES: readonly RegExp[] = [
	...SUPPRESSIONS,
	/^@ts-/u,
	/^biome-ignore/u,
	/^(?:eslint|oxlint|stylelint)-(?:disable|enable)/u,
	/^[#@]__(?:PURE|NO_SIDE_EFFECTS)__/u,
	/^(?:c8|v8|istanbul) ignore/u,
];

const TRIPLE_SLASH = /^\/\/\/\s*</u;

export function textOf(comment: SourceComment): string {
	return comment.body.join("\n");
}

export function isJsdoc(comment: SourceComment): boolean {
	return comment.kind === "block" && comment.text.startsWith("/**") && comment.text !== "/**/";
}

export function isDirective(comment: SourceComment): boolean {
	const first = comment.body.find((line) => line !== "") ?? "";
	return TRIPLE_SLASH.test(comment.text) || DIRECTIVES.some((directive) => directive.test(first));
}
