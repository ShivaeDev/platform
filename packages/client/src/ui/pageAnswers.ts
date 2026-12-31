import { Result } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import { type Answers, answersOf } from "#ui/answers.ts";
import type { Page } from "#ui/pages.ts";

// Nothing for a page that crashes while it says what it reads. It does so again where its view is drawn, and that place shows it.
export function pageAnswers(page: Page<unknown> | undefined, route: unknown): Atom.Atom<Answers> | undefined {
	return Result.getOrUndefined(Result.try(() => answersOf(page?.queries?.(route) ?? {})));
}
