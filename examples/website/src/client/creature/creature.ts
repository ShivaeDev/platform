import type { Html } from "effect/ui/html";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { coatShapes } from "#client/creature/coatShapes.ts";
import { faceShapes } from "#client/creature/faceShapes.ts";
import { hatShapes } from "#client/creature/hatShapes.ts";
import { filledShape, outlinedShape, renderShapes } from "#client/creature/shapes.ts";
import { toolShapes } from "#client/creature/toolShapes.ts";
import { wingShapes } from "#client/creature/wingShapes.ts";
import type { Tool } from "#client/tools/toolbox.ts";
import type { CreatureLook } from "#modules/chalk/shapes.ts";

export type NamedCreature = typeof CreatureLook.Type;
export type VisitorOrJanitor = NamedCreature & { readonly isJanitor?: boolean };

export const DEFAULT_CREATURE: NamedCreature = {
	coat: "plain",
	colour: "yellow",
	face: "smile",
	hat: "none",
	name: "",
	temperament: "calm",
	wings: "round",
};
export const JANITOR = { ...DEFAULT_CREATURE, isJanitor: true, name: "The janitor" };

// A creature that is "still" only blinks and flaps its wings: it is a picture, or the tool it holds must stay under the mouse.
const POSE_CLASSES = { asleep: "is-asleep", flying: "is-flying", resting: "is-resting", still: undefined } as const;

interface CreatureOptions {
	readonly holding?: Tool | "nothing";
	readonly pose?: keyof typeof POSE_CLASSES;
}

const BODY = "M16 34C16 20 25 14 34 14S50 22 49 35 42 54 32 54 16 47 16 34Z";
const ARM_AND_LEGS = "M20 45 12 50M27 54v6M38 53v6";
const JANITOR_COLOUR = "#aeb8bd";
const JANITOR_CAP = [filledShape("M22 17a12 10 0 0 1 24 0l8 2H22z", "#5f7f96")];

// A visitor's little flying avatar, or the janitor. The files beside this one draw its parts, all in the units of this viewBox.
export function creature<M>(h: Html.H<M>, look: VisitorOrJanitor, { holding = "nothing", pose = "resting" }: CreatureOptions = {}) {
	const { coat, colour, face, hat, isJanitor = false, temperament, wings } = look;
	const bodyColour = isJanitor ? JANITOR_COLOUR : CHALK_COLOURS[colour];
	return h.svg
		.class("creature", POSE_CLASSES[pose], pose !== "still" && `is-${temperament}`)
		.attrs({ "aria-hidden": "true", viewBox: "-12 -6 80 72" })
		.children(
			h.g.class("creature-wings").children(renderShapes(h, wingShapes(wings))),
			renderShapes(h, [
				filledShape(BODY, bodyColour),
				...coatShapes(coat, colour === "white"),
				outlinedShape(ARM_AND_LEGS, bodyColour, 4),
				...faceShapes(face, pose === "asleep"),
				...(isJanitor ? JANITOR_CAP : hatShapes(hat)),
				...(holding === "nothing" ? [] : toolShapes(holding)),
			]),
		);
}
