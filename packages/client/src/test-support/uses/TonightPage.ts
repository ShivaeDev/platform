// Both, a round that is open until a fixed time: src/modules/tonight/client/OpenRoundBanner.ts. At a computer the invitation stands beside it.
import { Command } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { AtComputer } from "@shivaedev/client/ui/AtComputer.ts";
import { now } from "@shivaedev/client/ui/now.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Input } from "@shivaedev/kit/Input.ts";

const ENDS = 20 * 60_000;
const Name = Html.ref("Name", "input");

export const TonightPage = page("/tonight", {
	queries: () => ({ computer: AtComputer.atom, time: now }),
	state: { invites: false },
	title: "Tonight",
	view: (h, { computer, invites, set, time, title }) =>
		h.main(
			h.h1(title),
			h.p(time < ENDS ? `Open for ${Math.ceil((ENDS - time) / 60_000)} more minutes` : "The round is over"),
			computer && Button(h, "Invite somebody").on("click", set({ invites: true }, HtmlCommand.Focus.make({ ref: Name }).pipe(Command.asNoop))),
			invites && Input(h, "Their name").ref(Name),
		),
	who: "signedIn",
});
