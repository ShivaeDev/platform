import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { wishBox } from "#client/scenes/ask/wishBox.ts";
import { CopyPrompt } from "#client/scenes/CopyPrompt.ts";
import { ADDS, Add, type Order, promptOf, WISH } from "#client/scenes/order.ts";
import { sheetOf } from "#client/sheetOf.ts";

const SAYS: Record<Add, string> = { bell: "reminders", chart: "chart", live: "live", login: "log-in", phone: "phone" };

interface Words<M> {
	readonly asked: (add: Add) => M;
	readonly order: typeof Order.Type;
	readonly wrote: (wish: string) => M;
}

export function askWords<M>(h: Html.H<M>, { asked, order, wrote }: Words<M>) {
	const { adds } = order;
	const box = h.span
		.class("wish", "wish-box")
		.attrs({ "aria-label": "What your app does", contenteditable: "plaintext-only", role: "textbox", spellcheck: "false" })
		.onMount(wishBox().pipe(Mount.map(wrote)))
		.children(WISH);
	const buttons = Add.literals.map((add) => {
		const isOn = adds.includes(add);
		return Button(h, SAYS[add], { icon: (icon) => icon.i(isOn ? "✓" : "+"), variant: isOn ? "outline" : "default" })
			.key(add)
			.attr("aria-pressed", `${isOn}`)
			.on("click", asked(add));
	});
	return sheetOf(h, "ask-words").children(
		h.h1("Platform is", h.br, "not for you.", h.small("It’s for ", h.em("your agent."))),
		h.div.class("slip", adds.length === Add.literals.length && "full").children(
			h.p(
				"Build me an app with Platform. It ",
				box,
				".",
				adds.map((add) => h.span.key(add).children(" ", h.mark(ADDS[add]))),
			),
			h.div.class("foot").children(h.small("pnpm create @shivaedev/app"), CopyPrompt(h, { props: { text: promptOf(order), words: "Copy" } })),
		),
		h.div.class("asks").attrs({ "aria-label": "Ask for more", role: "group" }).children(buttons),
	);
}
