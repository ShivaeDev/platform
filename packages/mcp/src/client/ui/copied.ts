import type { Html } from "effect/ui/html";
import { CopyButton } from "@shivaedev/kit/CopyButton.ts";
import { Row } from "@shivaedev/kit/Row.ts";

export function copied<M>(h: Html.H<M>, text: string) {
	return Row(h).children(
		h.code.style({ flex: "1", minWidth: "0", overflowWrap: "anywhere", userSelect: "all" }).children(text),
		CopyButton(h, "Copy", { text, variant: "outline" }),
	);
}
