import { Clock, Effect, Queue, Semaphore } from "effect";
import { TestFiles } from "effect/ui/html/testing";
import { vi } from "vitest";
import { type DraftPersistence, draftSession } from "@shivaedev/client/adapters/draftSession.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { browser, noFiles } from "#test/order/browser.ts";
import { type FormEngine, opensPage } from "#test/page/formEngine.ts";
import { type FormServer, formServer } from "#test/page/formServer.ts";
import { formVerbs } from "#test/page/formVerbs.ts";
import type { Content } from "#test/page/openForm.ts";

const kit = storyKit({
	after: {
		opening: (engine) => opensPage(engine),
	},
	clock: "test",
	*create() {
		const clock = yield* Clock.Clock;
		const device = browser();
		const files = TestFiles.make();
		const saved = yield* Queue.unbounded<File>();
		const persistence: DraftPersistence = {
			files: noFiles,
			now: () => clock.currentTimeMillisUnsafe(),
			queue: yield* Semaphore.make(1),
			storage: device.storage,
		};
		const engine: FormEngine = {
			content: undefined,
			device,
			files: { ...files, download: (file) => Effect.andThen(files.download(file), Queue.offer(saved, file)) },
			page: undefined,
			persistence,
			saved,
			server: yield* formServer,
			session: draftSession("ada", persistence),
			visitor: false,
		};
		return engine;
	},
	inspect: ({ device, page, server }: FormEngine) => ({
		got: server.got,
		stored: device.stored(),
		...(page === undefined ? {} : pageState(page.root)),
	}),
	name: "form page",
	stages: ["server", "opening"],
	verbs: (engine: FormEngine, { tell }) => formVerbs(engine, tell),
});

export const forms = { it: kit.it };

export function shows(content: (server: FormServer) => Content) {
	return kit.trait("opening", "the page shows its form", (engine) => {
		engine.content = content(engine.server);
	});
}

export const nobodySignedIn = kit.trait("server", "nobody is signed in", (engine) => {
	engine.visitor = true;
});
export const holdsSaves = kit.trait("server", "the server takes its time over every save", ({ server }) => server.holds());
export const offline = kit.trait("server", "the server cannot be reached", ({ server }) => server.fails(server.offline));
export const crashes = kit.trait("server", "every save crashes", ({ server }) => server.fails(Effect.die(new Error("bug"))));

export function refuses(field: string, message: string) {
	return kit.trait("server", `the server refuses the ${field}: ${message}`, ({ server }) => server.fails(server.refusal(field, message)));
}

export const onPhone = kit.trait("server", "she writes with a finger", () =>
	Effect.acquireRelease(
		Effect.sync(() => {
			const all = globalThis.matchMedia("all");
			const none = globalThis.matchMedia("not all");
			return vi.spyOn(globalThis, "matchMedia").mockImplementation((query) => (query === "(pointer: coarse)" ? all : none));
		}),
		(mocked) => Effect.sync(() => mocked.mockRestore()),
	),
);
