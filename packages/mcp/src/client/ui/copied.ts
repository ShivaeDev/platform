import type { Html } from "effect/ui/html";
import { copyText } from "@shivaedev/client/adapters/copyText.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";

export function copied<M>(h: Html.H<M>, text: string, what: string) {
	return Row(h).children(
		h.code.style({ flex: "1", minWidth: "0", overflowWrap: "anywhere", userSelect: "all" }).children(text),
		Button(h, "Copy", {
			runs: send(copyText, text, { says: `Copied ${what}` }),
			variant: "outline",
		}),
	);
}
