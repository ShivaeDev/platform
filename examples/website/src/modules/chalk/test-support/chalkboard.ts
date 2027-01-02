import { DateTime, type Duration, Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { groupBlocks } from "#client/groupBlocks.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";
import type { COLOURS, PublicNote, WiperPath } from "#modules/chalk/shapes.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";
import { postgres } from "#test-support/postgres.ts";

const PLACEMENT = { colour: "blue", sheet: "ask-words", x: 500, y: 500 } as const;
const NEW_LOOK = { coat: "belly", colour: "pink", face: "wink", hat: "top", temperament: "loopy", wings: "bat" } as const;
const PETAL_POINTS = [
	[0, 0],
	[300, -900],
	[-300, -900],
] as const;

function openPage({ protocol }: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "protocol">) {
	return makeClient({ board: Board, visitor: Visitor }, { protocol }).client;
}
type Page = Effect.Success<ReturnType<typeof openPage>>;

const readNotes = Effect.fnUntraced(function* (page: Page) {
	const { firstNoteBlock, lastNoteBlock } = yield* page["board.blockRange"]();
	const { notes } = yield* page["board.notes"]({ blocks: groupBlocks(firstNoteBlock, lastNoteBlock).flat() });
	return notes;
});

const readWiperPaths = Effect.fnUntraced(function* (page: Page) {
	const { firstPathBlock, lastPathBlock } = yield* page["board.blockRange"]();
	const { wiperPaths } = yield* page["board.wiperPaths"]({ blocks: groupBlocks(firstPathBlock, lastPathBlock).flat() });
	return wiperPaths;
});

function chalkAttributesOf(recorded: readonly { readonly attributes: ReadonlyMap<string, unknown>; readonly name: string }[], name: string) {
	return recorded
		.filter((span) => span.name === name)
		.map((span) =>
			Object.fromEntries([...span.attributes].filter(([key]) => key.startsWith("chalk.")).sort(([left], [right]) => left.localeCompare(right))),
		);
}

function describeNotes(notes: readonly (typeof PublicNote.Type)[]) {
	return notes.map(({ pieces, stage, text }) => {
		const content = pieces === null ? (text ?? "no words") : `a line of ${pieces.flat().length} points`;
		return `${content}: ${stage}`;
	});
}

// Visitors in front of the real server and database, each a browser with the page open. "the stranger" is always there and has no account; everybody
// else joins with `guest("name")`. A line grows when `draws` gets the id that it returned before, and a second `smudges` by the same person replaces
// their wiper path with a longer one. `strangerSeesSweptPieceCounts` tells how many pieces of each line the janitor, a background job, has removed.
export const chalkboard = storyKit({
	...postgres,
	*create() {
		const spans = yield* spanRecorder;
		const host = yield* startedHost(app, web).pipe(Effect.withTracer(spans.tracer));
		const stranger = yield* openPage(yield* host.visitor());
		return { host, pages: new Map([["the stranger", stranger]]), spans, stranger };
	},
	name: "chalkboard",
	stages: ["guests"],
	verbs: ({ host, pages, spans, stranger }) => {
		function pageOf(name: string) {
			return Effect.fromNullishOr(pages.get(name));
		}
		return {
			draws: Effect.fn("ChalkboardStory.draws")(function* (
				name: string,
				xOffsets: readonly number[],
				{ done = false, line: noteId = null }: { readonly done?: boolean; readonly line?: number | null } = {},
			) {
				const page = yield* pageOf(name);
				const piece = xOffsets.map((xOffset) => [xOffset, 0] as const);
				const line = { ...PLACEMENT, beganAt: yield* DateTime.now, done, noteId, piece, strength: 3, tool: "spray" } as const;
				const { noteIds } = yield* page["visitor.drawLines"]({ lines: [line] });
				return noteIds[0] ?? null;
			}),
			passes: (duration: Duration.Input) => host.timePasses(duration),
			plants: Effect.fn("ChalkboardStory.plants")(function* (name: string, colour: (typeof COLOURS)[number]) {
				const page = yield* pageOf(name);
				yield* page["visitor.plantFlower"]({ petals: [{ colour, points: PETAL_POINTS }] });
			}),
			recordedChalkSpans: (name: string) => Effect.sync(() => chalkAttributesOf(spans.spans, name)),
			recordedSpanValues: () => spans.attributeValues(),
			renamesCreature: Effect.fn("ChalkboardStory.renamesCreature")(function* (name: string, creatureName: string) {
				const page = yield* pageOf(name);
				yield* page["visitor.changeLook"]({ ...NEW_LOOK, name: creatureName });
			}),
			runDueJobs: () => host.jobs.runUntilIdle(),
			smudges: Effect.fn("ChalkboardStory.smudges")(function* (name: string, points: (typeof WiperPath.Type)["points"]) {
				const page = yield* pageOf(name);
				const beganAt = yield* DateTime.now;
				const path = { beganAt, key: "first pass", points, sheet: PLACEMENT.sheet, size: 100, strength: 2, tool: "smudge" } as const;
				yield* page["visitor.wipe"]({ wipedNoteIds: [], wiperPaths: [path] });
			}),
			strangerSees: () => Effect.map(readNotes(stranger), describeNotes),
			strangerSeesChalkAndCreatures: () =>
				Effect.map(readNotes(stranger), (notes) =>
					notes.map(
						({ colour, creature, strength, tool }) => `${colour} ${tool} ${strength} of a ${creature.colour} creature with ${creature.wings} wings`,
					),
				),
			strangerSeesFlowers: () =>
				Effect.map(stranger["board.newestFlowers"](), ({ newest }) => newest.flatMap(({ petals }) => petals.map(({ colour }) => colour))),
			strangerSeesLastDay: () => Effect.map(stranger["board.lastDay"](), ({ notes }) => describeNotes(notes)),
			strangerSeesLinesBeingDrawn: () =>
				Effect.map(stranger["board.linesBeingDrawn"](), ({ lines }) => lines.map(({ pieces }) => pieces.map((piece) => piece.map(([x]) => x)))),
			strangerSeesSweptPieceCounts: () => Effect.map(stranger["board.linesBeingDrawn"](), ({ lines }) => lines.map(({ sweptPieces }) => sweptPieces)),
			strangerSeesWiperPaths: () =>
				Effect.map(readWiperPaths(stranger), (wiperPaths) =>
					wiperPaths.map(({ sheet, points, strength, tool }) => `${tool} ${strength} on ${sheet}, ${points.length} points long`),
				),
			wipes: Effect.fn("ChalkboardStory.wipes")(function* (name: string, words: string) {
				const page = yield* pageOf(name);
				const note = yield* Effect.fromNullishOr((yield* readNotes(stranger)).find(({ text }) => text === words));
				yield* page["visitor.wipe"]({ wipedNoteIds: [note.id], wiperPaths: [] });
			}),
			writes: Effect.fn("ChalkboardStory.writes")(function* (name: string, text: string) {
				const page = yield* pageOf(name);
				yield* page["visitor.writeText"]({ ...PLACEMENT, text });
			}),
		};
	},
});

export function guest(name: string) {
	return chalkboard.trait("guests", `${name} has joined as a guest`, function* ({ host, pages }) {
		const browser = yield* host.visitor();
		yield* browser.request("/api/auth/sign-in/anonymous", { body: "{}", headers: { "content-type": "application/json" }, method: "POST" });
		pages.set(name, yield* openPage(browser));
	});
}
