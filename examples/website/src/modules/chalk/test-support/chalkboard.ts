import { Array as Arr, DateTime, type Duration, Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";
import type { COLOURS, PublicNote, WiperPath } from "#modules/chalk/shapes.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";
import { postgres } from "#test-support/postgres.ts";

type Browser = Effect.Success<ReturnType<typeof httpVisitor>>;
type Note = typeof PublicNote.Type;

const PLACEMENT = { colour: "blue", sheet: "ask-words", x: 500, y: 500 } as const;
const NEW_LOOK = { coat: "belly", colour: "pink", face: "wink", hat: "top", temperament: "loopy", wings: "bat" } as const;
const MEDIUM_STRENGTH = 2;
const FULL_STRENGTH = 3;
const KEY_OF_EVERY_WIPER_PATH = "first pass";
const WIPER_SIZE = 100;
const PETAL_POINTS = [
	[0, 0],
	[300, -900],
	[-300, -900],
] as const;

const openPage = Effect.fnUntraced(function* ({ protocol }: Pick<Browser, "protocol">) {
	return yield* makeClient({ board: Board, visitor: Visitor }, { protocol }).client;
});
type Page = Effect.Success<ReturnType<typeof openPage>>;

function blocksNewestFirst(firstBlock: number, lastBlock: number) {
	return firstBlock > lastBlock ? [] : Arr.range(firstBlock, lastBlock).toReversed();
}

// Reads like the real page does: first which blocks of notes and wiper paths there are, then each block by itself.
const readChalkboard = Effect.fnUntraced(function* (page: Page) {
	const { firstNoteBlock, firstPathBlock, lastNoteBlock, lastPathBlock } = yield* page["board.blockRange"]();
	const noteAnswers = yield* Effect.forEach(blocksNewestFirst(firstNoteBlock, lastNoteBlock), (block) => page["board.notes"]({ blocks: [block] }));
	const pathAnswers = yield* Effect.forEach(blocksNewestFirst(firstPathBlock, lastPathBlock), (block) =>
		page["board.wiperPaths"]({ blocks: [block] }),
	);
	return { notes: noteAnswers.flatMap(({ notes }) => notes), wiperPaths: pathAnswers.flatMap(({ wiperPaths }) => wiperPaths) };
});

function readNotes(page: Page) {
	return Effect.map(readChalkboard(page), ({ notes }) => notes);
}

function describeChalkAndCreature({ colour, creature, strength, tool }: Note) {
	return `${colour} ${tool} ${strength} of a ${creature.colour} creature with ${creature.wings} wings`;
}

function describeNotes(notes: readonly Note[]) {
	return notes.map(({ pieces, stage, text }) => {
		const content = pieces === null ? (text ?? "no words") : `a line of ${pieces.flat().length} points`;
		return `${content}: ${stage}`;
	});
}

// Stories about the chalkboard, played against the real server and database. Visitors write, draw lines, plant flowers and wipe on it, and each has a
// creature, their avatar. Each person in a story is a browser with the page open. "the stranger" is always there and has no account; everybody else
// joins with `guest("name")`. All chalk goes on "ask-words", one region of the page. A line grows when `draws` gets the id that it returned before.
// `smudges` adds a wiper path, and a second call by the same person replaces their path with a longer one. `strangerSeesSweptPieceCounts` tells how
// many pieces of each line the janitor, a background job, has removed because of their age, and `strangerSeesLastDay` shows the notes of the last
// day, also those that the janitor removed.
export const chalkboard = storyKit({
	...postgres,
	*create() {
		const host = yield* startedHost(app, web);
		const stranger = yield* openPage(yield* host.visitor());
		return { host, pages: new Map([["the stranger", stranger]]), stranger };
	},
	inspect: ({ pages, stranger }) => Effect.map(readNotes(stranger), (notes) => ({ chalkboard: describeNotes(notes), people: [...pages.keys()] })),
	name: "chalkboard",
	stages: ["guests"],
	verbs: ({ host, pages, stranger }, story) => {
		function pageOf(name: string) {
			const page = pages.get(name);
			return page === undefined ? Effect.die(new Error(`Give the story guest("${name}")`)) : Effect.succeed(page);
		}
		const findNote = Effect.fnUntraced(function* (words: string) {
			const note = (yield* readNotes(stranger)).find(({ text }) => text?.includes(words));
			return note ?? (yield* Effect.die(new Error(`${JSON.stringify(words)} is not on the chalkboard`)));
		});
		return {
			draws: Effect.fn("ChalkboardStory.draws")(function* (
				name: string,
				xOffsets: readonly number[],
				{ done = false, line: startedLineId = null }: { readonly done?: boolean; readonly line?: number | null } = {},
			) {
				story.tell(`${name} draws ${xOffsets.length} more points${done ? " and lifts the chalk" : ""}`);
				const piece = xOffsets.map((xOffset) => [xOffset, 0] as const);
				const line = {
					...PLACEMENT,
					beganAt: yield* DateTime.now,
					done,
					noteId: startedLineId,
					piece,
					strength: FULL_STRENGTH,
					tool: "spray",
				} as const;
				const { noteIds } = yield* (yield* pageOf(name))["visitor.drawLines"]({ lines: [line] });
				return noteIds[0] ?? null;
			}),
			passes: (duration: Duration.Input) => {
				story.tell(`${duration} pass`);
				return host.timePasses(duration);
			},
			plants: Effect.fn("ChalkboardStory.plants")(function* (name: string, colour: (typeof COLOURS)[number]) {
				story.tell(`${name} draws a ${colour} flower`);
				yield* (yield* pageOf(name))["visitor.plantFlower"]({ petals: [{ colour, points: PETAL_POINTS }] });
			}),
			renamesCreature: Effect.fn("ChalkboardStory.renamesCreature")(function* (name: string, creatureName: string) {
				story.tell(`${name} gives their creature a new look and calls it ${JSON.stringify(creatureName)}`);
				yield* (yield* pageOf(name))["visitor.changeLook"]({ ...NEW_LOOK, name: creatureName });
			}),
			runDueJobs: () => {
				story.tell("every job that waits runs");
				return host.jobs.runUntilIdle();
			},
			smudges: Effect.fn("ChalkboardStory.smudges")(function* (name: string, points: (typeof WiperPath.Type)["points"]) {
				story.tell(`${name} smudges the page along ${points.length} points`);
				const path = {
					beganAt: yield* DateTime.now,
					key: KEY_OF_EVERY_WIPER_PATH,
					points,
					sheet: PLACEMENT.sheet,
					size: WIPER_SIZE,
					strength: MEDIUM_STRENGTH,
					tool: "smudge",
				} as const;
				yield* (yield* pageOf(name))["visitor.wipe"]({ wipedNoteIds: [], wiperPaths: [path] });
			}),
			strangerSees: () => Effect.map(readNotes(stranger), describeNotes),
			strangerSeesChalkAndCreatures: () => Effect.map(readNotes(stranger), (notes) => notes.map(describeChalkAndCreature)),
			strangerSeesFlowers: () =>
				Effect.map(stranger["board.newestFlowers"](), ({ newest }) => newest.flatMap(({ petals }) => petals.map(({ colour }) => colour))),
			strangerSeesLastDay: () => Effect.map(stranger["board.lastDay"](), ({ notes }) => describeNotes(notes)),
			strangerSeesLinesBeingDrawn: () =>
				Effect.map(stranger["board.linesBeingDrawn"](), ({ lines }) => lines.map(({ pieces }) => pieces.map((piece) => piece.map(([x]) => x)))),
			strangerSeesSweptPieceCounts: () => Effect.map(stranger["board.linesBeingDrawn"](), ({ lines }) => lines.map(({ sweptPieces }) => sweptPieces)),
			strangerSeesWiperPaths: () =>
				Effect.map(readChalkboard(stranger), ({ wiperPaths }) =>
					wiperPaths.map(({ sheet, points, strength, tool }) => `${tool} ${strength} on ${sheet}, ${points.length} points long`),
				),
			wipes: Effect.fn("ChalkboardStory.wipes")(function* (name: string, words: string) {
				story.tell(`${name} wipes ${JSON.stringify(words)} away`);
				const { id } = yield* findNote(words);
				yield* (yield* pageOf(name))["visitor.wipe"]({ wipedNoteIds: [id], wiperPaths: [] });
			}),
			writes: Effect.fn("ChalkboardStory.writes")(function* (name: string, text: string) {
				story.tell(`${name} writes ${JSON.stringify(text)}`);
				yield* (yield* pageOf(name))["visitor.writeText"]({ ...PLACEMENT, text });
			}),
		};
	},
});

export function guest(name: string) {
	return chalkboard.trait("guests", `${name} has joined as a guest`, function* ({ host, pages }) {
		const browser = yield* host.visitor();
		const { status } = yield* browser.request("/api/auth/sign-in/anonymous", {
			body: "{}",
			headers: { "content-type": "application/json" },
			method: "POST",
		});
		if (status !== 200) {
			return yield* Effect.die(new Error(`Signing in as a guest answered ${status}`));
		}
		pages.set(name, yield* openPage(browser));
	});
}
