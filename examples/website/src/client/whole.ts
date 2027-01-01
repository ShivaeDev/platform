import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Api } from "#client/Api.ts";
import { depths } from "#client/depths.ts";
import { easel } from "#client/easel.ts";
import type { Joining } from "#client/follows.ts";
import { here } from "#client/here.ts";
import { INK } from "#client/ink.ts";
import { nav } from "#client/nav.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";
import { replay } from "#client/replay.ts";
import { Ask } from "#client/scenes/ask/Ask.ts";
import { Bugs } from "#client/scenes/bugs/Bugs.ts";
import { flowerbed } from "#client/scenes/flower/flowerbed.ts";
import { scenes } from "#client/scenes/scenes.ts";
import { secret } from "#client/secret/secret.ts";
import { sheets } from "#client/sheet.ts";
import { shownChalk } from "#client/shownChalk.ts";
import type { State } from "#client/state.ts";
import { isWiper } from "#client/tools/toolbox.ts";
import { tools } from "#client/tools/tools.ts";
import { Tunnel } from "#client/tunnel/Tunnel.ts";
import type { Heard } from "#client/wallNow.ts";
import { wiperPointer } from "#client/wiperPointer.ts";

function psst(h: Html.H<typeof Message.Type>, { secret: now }: typeof State.Type) {
	return now === "open" && h.button.key("psst").class("psst").attr("type", "button").on("click", Message.PressedDown()).children("psst, down here");
}

// Everything on the page, as it is for a stranger, for who has just drawn a flower, and for who knows the secret.
export function whole({ board, visitor }: Api, joining: Joining) {
	const Tools = tools(visitor);
	const Replay = replay(board);
	const Easel = easel(visitor);
	const Flowerbed = flowerbed({ board, visitor }, joining.becomeGuest);
	const Below = secret(board);
	const Here = here(board);
	return (h: Html.H<typeof Message.Type>, model: typeof State.Type, wall: Heard, isGuest: boolean) => {
		const { ahead, bucket, hand, made, order, passes, replaying, tookMs } = model;
		const isLive = model.secret === "known";
		const draws = isLive && !replaying;
		const tool = draws ? hand.tool : "none";
		const { arrived: saved, chalk } = shownChalk(model, wall, tool === "wiper" ? Message.PressedWipe : undefined);
		const sheet = sheets(
			h,
			isLive ? chalk : { ...chalk, newRubs: [], notes: [], wiped: [] },
			(part) =>
				draws
				&& Easel(h, {
					key: `easel-${part}`,
					onEmit: { Made: Message.Made, TookToken: Message.TookToken },
					props: { ahead, arrived: saved, hand, isDry: bucket.isEmpty, part, passes },
				}),
		);
		const wiper = h.span.key("wiper").onMount(wiperPointer().pipe(Mount.map((swipe) => Message.Swiped({ swipe }))));
		const flower = Flowerbed(h, { colour: hand.colour, isGuest, onEmit: { Planted: Message.Planted }, order });
		const isOpen = isLive || model.secret === "open";
		return h.main
			.class("page", tool !== "none" && "busy", isLive && "live")
			.style({ "--ink": INK[hand.colour] })
			.children(
				nav(
					h,
					isLive
						? {
								here: Here(h),
								own: Tools(h, { bucket, hand: { ...hand, tool }, onEmit: { Took: Message.Took } }),
								replay: { isOn: replaying, pressed: Message.PressedReplay() },
							}
						: undefined,
				),
				replaying && Replay(h, { onEmit: { Ended: () => Message.LeftReplay(), Showed: Message.Replayed } }),
				h.div
					.key("wall")
					.class("wall")
					.children(
						scenes(h, {
							ask: Ask(h, { onEmit: { Ordered: Message.Ordered }, props: { order } }),
							bugs: Bugs(h, { props: { order } }),
							flower,
							sheet,
						}),
						isOpen
							&& depths(h, {
								isFound: isLive,
								looks: (isSeen) => Message.Looked({ isSeen }),
								secret: Below(h, {
									isHolding: tool !== "none",
									onEmit: { PressedReplay: () => Message.PressedReplay(), TookChalk: () => Message.TookChalk() },
								}),
								sheet,
								tunnel: Tunnel(h, { props: { ahead, bucket, made, tookMs, wall } }),
							}),
						isWiper(tool) && wiper,
					),
				psst(h, model),
			);
	};
}
