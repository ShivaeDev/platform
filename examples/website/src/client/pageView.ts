import type { Effect } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Api } from "#client/Api.ts";
import type { BoardData } from "#client/BoardData.ts";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { chalkToShow } from "#client/chalkToShow.ts";
import { dayReplay } from "#client/dayReplay.ts";
import { drawingLayer } from "#client/drawingLayer.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";
import { peopleOnline } from "#client/peopleOnline.ts";
import { Ask } from "#client/scenes/ask/Ask.ts";
import { Bugs } from "#client/scenes/bugs/Bugs.ts";
import { flowerbed } from "#client/scenes/flower/flowerbed.ts";
import { sections } from "#client/scenes/sections.ts";
import { secretContent } from "#client/secret/content.ts";
import { secretSections } from "#client/secret/sections.ts";
import { sheetRenderer } from "#client/sheetRenderer.ts";
import type { State } from "#client/state.ts";
import { isWipingTool } from "#client/tools/toolbox.ts";
import { visitorTools } from "#client/tools/visitor.ts";
import { topBar } from "#client/topBar.ts";
import { trackWiperPointer } from "#client/trackWiperPointer.ts";
import { Tunnel } from "#client/tunnel/Tunnel.ts";

// Everything on the page. A stranger sees the scenes. Drawing the flower makes them a guest and opens the secret below it. Once they have found the
// secret, they also see everybody's chalk, the tools to draw with and who else is here. The app that they put together in the first scene, the `order`,
// shows up in the later ones.
export function pageView({ board, visitor }: Api, becomeGuest: Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>) {
	const VisitorTools = visitorTools(visitor);
	const DayReplay = dayReplay(board);
	const DrawingLayer = drawingLayer(visitor);
	const Flowerbed = flowerbed({ board, visitor }, becomeGuest);
	const SecretContent = secretContent(board);
	const PeopleOnline = peopleOnline(board);
	return (h: Html.H<typeof Message.Type>, model: typeof State.Type, boardData: BoardData) => {
		const { hand, isReplaying, lastSaveDelayMs, order, ownNoteKeys, ownWiperPaths, rateLimit, secretStage, serverClockOffsetMs } = model;
		const isGuest = ["opening", "open", "found"].includes(secretStage);
		const isSecretOpen = ["open", "found"].includes(secretStage);
		const isSecretFound = secretStage === "found";
		const canDraw = isSecretFound && !isReplaying;
		const tool = canDraw ? hand.tool : "none";
		const { ownNoteIdsOnBoard, chalk } = chalkToShow(model, boardData, tool === "wiper" ? Message.PressedWipe : undefined);
		const renderSheet = sheetRenderer(
			h,
			isSecretFound ? chalk : { ...chalk, newWiperPaths: [], notes: [], wiperPaths: [] },
			(sheet) =>
				canDraw
				&& DrawingLayer(h, {
					key: `drawing-layer-${sheet}`,
					onEmit: { NotesMade: Message.NotesMade, SavesLeftChanged: Message.SavesLeftChanged },
					props: { hand, isRateLimitUsedUp: rateLimit.isUsedUp, ownNoteIdsOnBoard, ownWiperPaths, serverClockOffsetMs, sheet },
				}),
		);
		const liveControls = isSecretFound
			? {
					peopleOnline: PeopleOnline(h),
					replay: { isOn: isReplaying, onPress: Message.PressedReplay() },
					visitorTools: VisitorTools(h, { hand: { ...hand, tool }, onEmit: { ToolChanged: Message.ToolChanged }, rateLimit }),
				}
			: undefined;
		const scenes = sections(h, {
			ask: Ask(h, { onEmit: { AppOrdered: Message.AppOrdered }, props: { order } }),
			bugs: Bugs(h, { props: { order } }),
			flower: Flowerbed(h, { colour: hand.colour, isGuest, onEmit: { FlowerPlanted: Message.SavesLeftChanged }, order }),
			renderSheet,
		});
		const secret =
			isSecretOpen
			&& secretSections(h, {
				isSecretFound,
				onVisibilityChange: (isVisible) => Message.SecretVisibilityChanged({ isVisible }),
				renderSheet,
				secret: SecretContent(h, {
					hasToolInHand: tool !== "none",
					onEmit: { ChalkTaken: () => Message.ChalkTaken(), PressedReplay: () => Message.PressedReplay() },
				}),
				tunnel: Tunnel(h, { props: { boardData, lastSaveDelayMs, ownNoteKeys, rateLimit, serverClockOffsetMs } }),
			});
		const secretHint = h.button
			.key("secret-hint")
			.class("secret-hint")
			.attr("type", "button")
			.on("click", Message.PressedSecretHint())
			.children("psst, down here");
		const wiperTracker = h.span.key("wiper-tracker").onMount(trackWiperPointer().pipe(Mount.map((touch) => Message.WiperMoved({ touch }))));
		return h.main
			.class("page", tool !== "none" && "is-tool-in-hand", isSecretFound && "is-secret-found")
			.style({ "--chalk-colour": CHALK_COLOURS[hand.colour] })
			.children(
				topBar(h, liveControls),
				isReplaying && DayReplay(h, { onEmit: { FrameShown: Message.ReplayAdvanced, ReplayEnded: () => Message.ReplayEnded() } }),
				h.div
					.key("chalkboard")
					.class("chalkboard")
					.children(scenes, secret, isWipingTool(tool) && wiperTracker),
				secretStage === "open" && secretHint,
			);
	};
}
