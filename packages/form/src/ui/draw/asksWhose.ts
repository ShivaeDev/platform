import { Predicate } from "effect";
import { Button } from "@shivaedev/kit/Button.ts";
import { Details } from "@shivaedev/kit/Details.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import { type Drawn, isInside } from "#ui/state/Drawn.ts";

function nameOf({ names }: Drawn, field: string): string {
	return [...names].find(([path]) => isInside(path, field))?.[1] ?? field;
}

export function overtakenWords({ drawn, form }: Pick<Drawing, "drawn" | "form">): string {
	const names = form.overtaken.map((field) => nameOf(drawn, field));
	const all = [names.slice(0, -1).join(", "), names.at(-1)].filter((part) => part !== "").join(" and ");
	return `Somebody changed ${all} while you were writing.`;
}

// Stands beside the button that saves, which waits for the answer.
export function asksWhose({ drawn, form, h, scope }: Drawing) {
	if (form.overtaken.length === 0) {
		return false;
	}
	const words = overtakenWords({ drawn, form });
	const texts = scope.group.flatMap(([field, { kind }]) => {
		const theirs = form.theirsAt(field);
		return kind === "text" && (Predicate.isString(theirs) || Predicate.isNumber(theirs)) ? [[nameOf(drawn, field), String(theirs)] as const] : [];
	});
	return Stack(h)
		.class("kit-asks-whose")
		.attrs({ "aria-label": words, "data-asks-whose": "", role: "group", tabindex: "-1" })
		.children(
			h.p(words),
			texts.length > 0 && Details(h, "Show theirs").children(texts.map(([name, text]) => h.p.key(name).children(h.strong(name), h.br, text))),
			Row(h).children(
				form.keepMine(Button(h, "Keep mine", { size: "sm", variant: "outline" })),
				form.takeTheirs(Button(h, "Take theirs", { size: "sm", variant: "outline" })),
			),
		);
}
