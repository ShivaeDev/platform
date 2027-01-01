import { Array as Arr, DateTime, type Duration, Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";
import type { Chalk, COLOURS, Rub } from "#modules/chalk/shapes.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";
import { postgres } from "#test-support/postgres.ts";

const SPOT = { colour: "blue", part: "ask-words", x: 500, y: 500 } as const;

const DRESSED = { coat: "belly", colour: "pink", face: "wink", hat: "top", manner: "loopy", wings: "bat" } as const;

const pageOf = Effect.fnUntraced(function* ({ protocol }: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "protocol">) {
	return yield* makeClient({ board: Board, visitor: Visitor }, { protocol }).client;
});

function blocksFrom(first: number, last: number) {
	return first > last ? [] : Arr.range(first, last).toReversed();
}

// As a window does it: which blocks there are, and then each of them.
const readsWall = Effect.fnUntraced(function* (page: Effect.Success<ReturnType<typeof pageOf>>) {
	const { firstNotes, firstRubs, lastNotes, lastRubs } = yield* page["board.blocks"]();
	const notes = yield* Effect.forEach(blocksFrom(firstNotes, lastNotes), (block) => page["board.shown"]({ blocks: [block] }));
	const rubs = yield* Effect.forEach(blocksFrom(firstRubs, lastRubs), (block) => page["board.rubs"]({ blocks: [block] }));
	return { notes: notes.flatMap((block) => block.notes), rubs: rubs.flatMap((block) => block.rubs) };
});

function left({ strokes, text }: typeof Chalk.Type) {
	return strokes === null ? (text ?? "no words") : `a line of ${strokes.flat().length} points`;
}

function read(notes: readonly (typeof Chalk.Type)[]) {
	return notes.map((note) => `${left(note)}: ${note.stage}`);
}

export const wall = storyKit({
	...postgres,
	*create() {
		const host = yield* startedHost(app, web);
		const stranger = yield* pageOf(yield* host.visitor());
		return { host, pages: new Map([["the stranger", stranger]]), stranger };
	},
	inspect: ({ pages, stranger }) => Effect.map(readsWall(stranger), ({ notes }) => ({ people: [...pages.keys()], wall: read(notes) })),
	name: "wall",
	stages: ["guests"],
	verbs: ({ host, pages, stranger }, story) => {
		function pageFor(name: string) {
			const page = pages.get(name);
			return page === undefined ? Effect.die(new Error(`Give the story guest("${name}")`)) : Effect.succeed(page);
		}
		const noteWith = Effect.fnUntraced(function* (words: string) {
			const { notes } = yield* readsWall(stranger);
			const note = notes.find(({ text }) => text?.includes(words));
			return note ?? (yield* Effect.die(new Error(`${JSON.stringify(words)} is not on the wall`)));
		});
		return {
			colours: () =>
				Effect.map(readsWall(stranger), ({ notes }) =>
					notes.map(({ by, colour, strength, tool }) => `${colour} ${tool} ${strength} of a ${by.colour} creature with ${by.wings} wings`),
				),
			draws: Effect.fn("WallStory.draws")(function* (
				name: string,
				points: readonly number[],
				how: { readonly done?: boolean; readonly line?: number | null } = {},
			) {
				story.tell(`${name} draws ${points.length} more points${how.done === true ? " and lifts the chalk" : ""}`);
				const piece = points.map((x) => [x, 0] as const);
				const line = {
					...SPOT,
					beganAt: yield* DateTime.now,
					done: how.done ?? false,
					id: how.line ?? null,
					piece,
					strength: 3,
					tool: "spray",
				} as const;
				const { ids } = yield* (yield* pageFor(name))["visitor.draw"]({ lines: [line] });
				return ids[0] ?? null;
			}),
			jobsRun: () => {
				story.tell("every job that waits runs");
				return host.jobs.runUntilIdle();
			},
			passes: (duration: Duration.Input) => {
				story.tell(`${duration} pass`);
				return host.timePasses(duration);
			},
			plants: Effect.fn("WallStory.plants")(function* (name: string, colour: (typeof COLOURS)[number]) {
				story.tell(`${name} draws a ${colour} flower`);
				const petal = [
					[0, 0],
					[300, -900],
					[-300, -900],
				] as const;
				yield* (yield* pageFor(name))["visitor.plant"]({ petals: [{ colour, points: petal }] });
			}),
			renamesCreature: Effect.fn("WallStory.renamesCreature")(function* (name: string, next: string) {
				story.tell(`${name} calls their creature ${JSON.stringify(next)}`);
				yield* (yield* pageFor(name))["visitor.dress"]({ ...DRESSED, name: next });
			}),
			replay: () => Effect.map(stranger["board.today"](), ({ notes }) => read(notes)),
			rubs: Effect.fn("WallStory.rubs")(function* (name: string, points: (typeof Rub.Type)["points"]) {
				story.tell(`${name} rubs over the page along ${points.length} points`);
				const rub = { beganAt: yield* DateTime.now, key: "first pass", part: SPOT.part, points, size: 100, strength: 2, tool: "smudge" } as const;
				yield* (yield* pageFor(name))["visitor.wipe"]({ gone: [], rubs: [rub] });
			}),
			strangerSees: () => Effect.map(readsWall(stranger), ({ notes }) => read(notes)),
			strangerSeesFlowers: () =>
				Effect.map(stranger["board.bed"](), ({ newest }) => newest.flatMap(({ petals }) => petals.map(({ colour }) => colour))),
			strangerSeesRubs: () =>
				Effect.map(readsWall(stranger), ({ rubs }) =>
					rubs.map(({ part, points, strength, tool }) => `${tool} ${strength} on ${part}, ${points.length} points long`),
				),
			strangerWatches: () =>
				Effect.map(stranger["board.growing"](), ({ lines }) => lines.map(({ strokes }) => strokes.map((piece) => piece.map(([x]) => x)))),
			swept: () => Effect.map(stranger["board.growing"](), ({ lines }) => lines.map((line) => line.swept)),
			wipes: Effect.fn("WallStory.wipes")(function* (name: string, words: string) {
				story.tell(`${name} wipes ${JSON.stringify(words)} away`);
				const { id } = yield* noteWith(words);
				yield* (yield* pageFor(name))["visitor.wipe"]({ gone: [id], rubs: [] });
			}),
			writes: Effect.fn("WallStory.writes")(function* (name: string, text: string) {
				story.tell(`${name} writes ${JSON.stringify(text)}`);
				yield* (yield* pageFor(name))["visitor.write"]({ ...SPOT, text });
			}),
		};
	},
});

export function guest(name: string) {
	return wall.trait("guests", `${name} pressed the button and is a guest`, function* ({ host, pages }) {
		const browser = yield* host.visitor();
		const { status } = yield* browser.request("/api/auth/sign-in/anonymous", {
			body: "{}",
			headers: { "content-type": "application/json" },
			method: "POST",
		});
		if (status !== 200) {
			return yield* Effect.die(new Error(`The button answered ${status}`));
		}
		pages.set(name, yield* pageOf(browser));
	});
}
