import { String } from "effect";
import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { wordsAt } from "#ui/draw/wordsAt.ts";
import { type Drawn, isInside } from "#ui/state/Drawn.ts";

const A_LINE = 60;
const GIVES_UP = { confirm: "Take theirs", description: "What you wrote is then gone.", title: "Give up your text?" };

// A list may stand in one of several cases, which is then the field.
function isLong({ drawn, form }: Drawing, field: string) {
	const mine = form.draftAt(field);
	return typeof mine === "string" ? mine.length > A_LINE : [...drawn.rows].some((list) => isInside(list, field));
}

// The form draws no name for a control that the page draws by itself, so "heroImage" is then "Hero image".
function nameOf({ names }: Drawn, field: string): string {
	const words = field
		.slice(field.lastIndexOf(".") + 1)
		.replaceAll(/(?<=[a-z\d])(?=[A-Z])/gu, " ")
		.toLowerCase();
	return [...names].find(([path]) => isInside(path, field))?.[1] ?? String.capitalize(words);
}

export function overtakenWords({ drawn, form }: Pick<Drawing, "drawn" | "form">): string {
	const names = form.overtaken.map((field) => nameOf(drawn, field));
	const all = [names.slice(0, -1).join(", "), names.at(-1)].filter((part) => part !== "").join(" and ");
	return `Somebody changed ${all} while you were writing. Choose whose to save.`;
}

function theirsOf({ drawn, form, h }: Drawing, field: string) {
	const theirs = form.theirsAt(field);
	if (theirs === null || theirs === "") {
		return h.p.children("They left it empty.");
	}
	return [...drawn.reads.keys()].some((path) => isInside(path, field)) && h.p.children(wordsAt(drawn, field, theirs));
}

export function asksWhose(drawing: Drawing) {
	const { drawn, form, h } = drawing;
	if (form.overtaken.length === 0) {
		return false;
	}
	return h.div.class("kit-versions").children(
		h.p(overtakenWords(drawing)),
		form.overtaken.map((field) => {
			const name = nameOf(drawn, field);
			return h.div
				.key(field)
				.attrs({ "aria-label": `Somebody changed ${name}`, "data-asks-whose": "", role: "group", tabindex: "-1" })
				.children(
					h.strong(`${name}, theirs`),
					theirsOf(drawing, field),
					Row(h).children(
						Button(h, "Keep mine", { size: "sm", variant: "outline" }).on("click", ViewMessage.Filled({ fill: { field, whose: "mine" } })),
						Button(h, "Take theirs", { asks: isLong(drawing, field) && GIVES_UP, size: "sm", variant: "outline" }).on(
							"click",
							ViewMessage.Filled({ fill: { field, whose: "theirs" } }),
						),
					),
				);
		}),
	);
}
