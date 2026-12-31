import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Row } from "@shivaedev/kit/Row.ts";

interface Program {
	readonly detail: string;
	readonly id: string;
	readonly name: string;
}

// A program chose its name itself, so it takes three lines at most and its letters cannot turn the words around it.
export function programRow<M, R>(h: Html.H<M>, { detail, id, name }: Program, button: View.Content<M, R>) {
	return Row(h)
		.key(id)
		.children(h.div.style({ flex: "1", minWidth: "0" }).children(programName(h, name), h.p.class("kit-hint").children(detail)), button);
}

export function programName<M>(h: Html.H<M>, name: string) {
	return h.div(
		h.bdi
			.style({ display: "-webkit-box", overflow: "hidden", overflowWrap: "anywhere", webkitBoxOrient: "vertical", webkitLineClamp: "3" })
			.children(name),
	);
}
