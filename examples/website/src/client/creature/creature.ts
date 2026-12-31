import type { Html } from "effect/ui/html";
import { coatOf } from "#client/creature/coatOf.ts";
import { faceOf } from "#client/creature/faceOf.ts";
import { hatOf } from "#client/creature/hatOf.ts";
import { heldOf } from "#client/creature/heldOf.ts";
import { filled, shapesOf, stroked } from "#client/creature/shapesOf.ts";
import { wingsOf } from "#client/creature/wingsOf.ts";
import { INK } from "#client/ink.ts";
import type { Tool } from "#client/tools/toolbox.ts";
import type { Look } from "#modules/chalk/shapes.ts";

type Dressed = Omit<typeof Look.Type, "name">;
export type Who = Dressed & { readonly name: string };

const PLAIN: Dressed = { coat: "plain", colour: "yellow", face: "smile", hat: "none", manner: "calm", wings: "round" };
export const JANITOR = { ...PLAIN, isJanitor: true, name: "The janitor" };
export const NOBODY: Who = { ...PLAIN, name: "" };

interface Doing {
	readonly holding?: Tool | "nothing";
	// "still" keeps the tool at the mouse.
	readonly how?: "asleep" | "flies" | "rests" | "still";
}

const CAP = [filled("M22 17a12 10 0 0 1 24 0l8 2H22z", "#5f7f96")];

export function creature<M>(h: Html.H<M>, who: Who & { readonly isJanitor?: boolean }, { holding = "nothing", how = "rests" }: Doing = {}) {
	const { coat, colour, face, hat, isJanitor = false, manner, wings } = who;
	const ink = isJanitor ? "#aeb8bd" : INK[colour];
	return h.svg
		.class("creature", how, how !== "still" && manner)
		.attrs({ "aria-hidden": "true", viewBox: "-12 -6 80 72" })
		.children(
			h.g.class("wing").children(shapesOf(h, wingsOf(wings))),
			shapesOf(h, [
				filled("M16 34C16 20 25 14 34 14S50 22 49 35 42 54 32 54 16 47 16 34Z", ink),
				...coatOf(coat, colour === "white"),
				stroked("M20 45 12 50M27 54v6M38 53v6", ink, 4),
				...faceOf(face, how === "asleep"),
				...(isJanitor ? CAP : hatOf(hat)),
				...(holding === "nothing" ? [] : heldOf(holding)),
			]),
		);
}
