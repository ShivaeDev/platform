import { View } from "effect/ui";
import { expect, it } from "vitest";
import { Drawing } from "#holding/Drawing.ts";
import { type Held, heldAtFirst } from "#holding/Held.ts";
import type { Press } from "#holding/Press.ts";
import { step } from "#holding/step.ts";
import { teller, type What } from "#holding/teller.ts";
import { pressOf } from "#pressing/pressOf.ts";
import { Remove } from "#test/RowsPage.ts";

const DEEP = 7;
const asks = { description: "Gone", title: "Sure?" };

// Where a control and what it started can be after some presses and answers.
interface World {
	readonly held: Held;
	readonly pending: readonly Press[];
	readonly told: number;
}

function drawingOf(is?: boolean) {
	return new Drawing({ control: () => View.text(""), is }, { opens: () => undefined, place: "", text: "Drop" });
}

function pressing(options: { readonly asks?: typeof asks; readonly wants?: boolean }) {
	return pressOf({ ...options, by: {}, onDone: "done", runs: Remove.make({ id: `${options.wants}` }), words: "Drop" }, teller(undefined));
}

function after(world: World, what: What, drawing: Drawing): World {
	const { keeps, runs, sends } = step(world.held, what, drawing);
	const held = { ...world.held, ...keeps };
	const isOver = what._tag === "Answered" || what._tag === "Failed";
	const started = runs?._tag === "Effect" && runs.name === "Remove" && held.press !== undefined ? [held.press] : [];
	return { held, pending: [...(isOver ? world.pending.slice(1) : world.pending), ...started], told: world.told + (sends === undefined ? 0 : 1) };
}

function breaches(drawing: Drawing, happens: (world: World) => readonly What[], isBroken: (world: World) => boolean) {
	const found: string[][] = [];
	function walk(world: World, path: readonly string[]) {
		if (isBroken(world)) {
			found.push([...path]);
		} else if (path.length < DEEP) {
			for (const what of happens(world)) {
				walk(after(world, what, drawing), [...path, what._tag]);
			}
		}
	}
	walk({ held: heldAtFirst(), pending: [], told: 0 }, []);
	return found;
}

const answers: readonly What[] = [
	{ _tag: "Answered", sends: "done" },
	{ _tag: "Failed", elsewhere: false, words: "no" },
];

it("in any order of presses and answers a button runs once at a time, and never asks", () => {
	const press = pressing({});
	expect(
		breaches(
			drawingOf(),
			({ pending }) => [{ _tag: "Pressed", press }, { _tag: "Confirmed" }, { _tag: "Refused" }, ...(pending.length > 0 ? answers : [])],
			({ held, pending }) => pending.length !== Number(held.running) || held.asking || (held.running && held.failed !== undefined),
		),
	).toStrictEqual([]);
});

it("a button that asks runs only after a yes, and its question stays while it runs", () => {
	const press = pressing({ asks });
	expect(
		breaches(
			drawingOf(),
			({ pending }) => [
				{ _tag: "Pressed", press },
				{ _tag: "Confirmed" },
				{ _tag: "Refused" },
				{ _tag: "QuestionSettled" },
				...(pending.length > 0 ? answers : []),
			],
			({ held, pending }) => pending.length !== Number(held.running) || (held.running && !held.asking),
		),
	).toStrictEqual([]);
});

it("a switch pressed in any order ends where the person left it, or where the page says", () => {
	const drawing = drawingOf(false);
	expect(
		breaches(
			drawing,
			({ held, pending }) => [
				{ _tag: "Pressed", press: pressing({ wants: held.wants !== true }) },
				{ _tag: "Redrawn" },
				...(pending.length > 0 ? answers : []),
			],
			({ held, pending }) =>
				pending.length !== Number(held.running) || (!held.running && held.wants !== undefined && held.wants !== held.press?.does.wants),
		),
	).toStrictEqual([]);
});
