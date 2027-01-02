import { Effect, Exit, Option, type Queue, Scope } from "effect";
import type { TestFiles } from "effect/ui/html/testing";
import { type DraftPersistence, draftSession } from "@shivaedev/client/adapters/draftSession.ts";
import type { browser } from "#test/order/browser.ts";
import type { FormServer } from "#test/page/formServer.ts";
import { type Content, openFormPage } from "#test/page/openForm.ts";

type Page = Effect.Success<ReturnType<typeof openFormPage>> & { readonly scope: Scope.Closeable };

export interface FormEngine {
	content: Content | undefined;
	readonly device: ReturnType<typeof browser>;
	// The files that she picks from her device.
	readonly files: ReturnType<typeof TestFiles.make>;
	page: Page | undefined;
	readonly persistence: DraftPersistence;
	readonly saved: Queue.Queue<File>;
	readonly server: FormServer;
	session: ReturnType<typeof draftSession>;
	visitor: boolean;
}

export function openPage({ page }: FormEngine) {
	return Option.getOrThrowWith(Option.fromUndefinedOr(page), () => new Error("The page opens after the traits have prepared it"));
}

function closesPage(engine: FormEngine) {
	return Scope.close(openPage(engine).scope, Exit.void);
}

export const opensPage = Effect.fnUntraced(function* (engine: FormEngine) {
	if (engine.content === undefined) {
		return yield* Effect.die(new Error("Say what stands on the page with `shows`"));
	}
	const scope = yield* Effect.acquireRelease(Scope.make(), (made) => Scope.close(made, Exit.void));
	const page = openFormPage(engine.content, engine.visitor ? undefined : engine.session, engine.files);
	engine.page = { ...(yield* Scope.provide(page, scope)), scope };
});

// Loads the page again, for the same person or for another one.
export const loadsAgain = Effect.fnUntraced(function* (engine: FormEngine, person = engine.session.id) {
	yield* closesPage(engine);
	engine.session = draftSession(person, engine.persistence);
	engine.session.sweep();
	yield* opensPage(engine);
});
