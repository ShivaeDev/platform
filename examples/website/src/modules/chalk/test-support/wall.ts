import { type Duration, Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";
import { app } from "#server/app.ts";
import { web } from "#server/web.ts";
import { postgres } from "#test-support/postgres.ts";

const SPOT = { part: "hero", x: 500, y: 500 } as const;

const pageOf = Effect.fnUntraced(function* ({ protocol }: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "protocol">) {
	return yield* makeClient({ board: Board, visitor: Visitor }, { protocol }).client;
});

function read(notes: readonly (typeof Chalk.Type)[]) {
	return notes.map(({ stage, text }) => `${text ?? "no words"}: ${stage}`);
}

export const wall = storyKit({
	...postgres,
	*create() {
		const host = yield* startedHost(app, web);
		const stranger = yield* pageOf(yield* host.visitor());
		return { host, pages: new Map([["the stranger", stranger]]), stranger };
	},
	inspect: ({ pages, stranger }) => Effect.map(stranger["board.shown"](), (shown) => ({ people: [...pages.keys()], wall: read(shown) })),
	name: "wall",
	stages: ["guests"],
	verbs: ({ host, pages, stranger }, story) => {
		function pageFor(name: string) {
			const page = pages.get(name);
			return page === undefined ? Effect.die(new Error(`Give the story guest("${name}")`)) : Effect.succeed(page);
		}
		return {
			jobsRun: () => {
				story.tell("every job that waits runs");
				return host.jobs.runUntilIdle();
			},
			passes: (duration: Duration.Input) => {
				story.tell(`${duration} pass`);
				return host.timePasses(duration);
			},
			renamesCreature: Effect.fn("WallStory.renamesCreature")(function* (name: string, next: string) {
				story.tell(`${name} calls their creature ${JSON.stringify(next)}`);
				yield* (yield* pageFor(name))["visitor.dress"]({ colour: "pink", hat: "top", name: next });
			}),
			replay: () => Effect.map(stranger["board.today"](), read),
			strangerSees: () => Effect.map(stranger["board.shown"](), read),
			wipes: Effect.fn("WallStory.wipes")(function* (name: string, text: string) {
				story.tell(`${name} wipes ${JSON.stringify(text)} away`);
				const note = (yield* stranger["board.shown"]()).find((each) => each.text === text);
				if (note === undefined) {
					return yield* Effect.die(new Error(`${JSON.stringify(text)} is not on the wall`));
				}
				return yield* (yield* pageFor(name))["visitor.wipe"]({ id: note.id });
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
