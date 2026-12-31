import { Effect, Stream } from "effect";
import { Tool } from "effect/ai";
import { type Atom, AtomRegistry } from "effect/reactivity";
import { newId } from "#adapters/newId.ts";
import type { MadeWithInBrowser, ToolsOf } from "#inBrowser.ts";
import { eventsFrom } from "#talk/eventsFrom.ts";
import { heard } from "#talk/heard.ts";
import { messagesOf } from "#talk/messagesOf.ts";
import { runningIn } from "#talk/parts.ts";
import { answered, failed, progressed, resumed } from "#talk/steps.ts";
import type { CallPart, Talk } from "#talk/Talk.ts";

export interface Address<R> {
	readonly browser: MadeWithInBrowser<ToolsOf, unknown, R> | undefined;
	readonly path: string;
}

interface Answering<R> extends Address<R> {
	readonly forwardedProps: unknown;
	readonly run: string;
	readonly talk: Atom.Writable<Talk>;
}

// How often in a row the page's own tools send an agent on. A model that asks for them without end stops here, also when nobody is looking.
const ROUNDS = 20;
const CUT = "The answer broke off. Try again.";

function described(tool: Tool.Any) {
	return { description: Tool.getDescription(tool) ?? "", name: tool.name, parameters: Tool.getJsonSchema(tool) };
}

export const answering = Effect.fnUntraced(function* <R>({ browser, forwardedProps, path, run, talk }: Answering<R>) {
	const registry = yield* AtomRegistry.AtomRegistry;
	const page = browser?.tools ?? {};
	const names = new Set(Object.keys(page));
	const tools = Object.values(page).map(described);
	// What comes late, such as from a tool that takes its time to clean up, belongs to no other answer.
	function change(next: (now: Talk) => Talk) {
		return Effect.sync(() => {
			const now = registry.get(talk);
			if ("run" in now.now && now.now.run === run) {
				registry.set(talk, next(now));
			}
		});
	}
	const hears = Effect.suspend(() => {
		const now = registry.get(talk);
		const input = {
			context: [],
			messages: messagesOf(now),
			runId: newId(),
			threadId: now.threadId,
			tools,
		};
		return eventsFrom(path, forwardedProps === undefined ? input : { ...input, forwardedProps }).pipe(
			Stream.takeUntil(({ type }) => type === "RUN_FINISHED" || type === "RUN_ERROR"),
			Stream.runForEach((event) => change((before) => heard(before, event, names))),
			Effect.catch(({ message }) => change((before) => failed(before, message))),
		);
	});
	function uses({ run: runs }: MadeWithInBrowser<ToolsOf, unknown, R>, { asked: params, id, name }: CallPart) {
		const works = runs({ id, name, params }, (progress) => change((before) => progressed(before, id, progress))).pipe(
			Effect.flatMap(({ content, isFailure }) => change((before) => answered(before, id, content, isFailure))),
		);
		const isStopped = AtomRegistry.toStream(registry, talk).pipe(
			Stream.takeUntil((now) => !runningIn(now).some((each) => each.id === id)),
			Stream.runDrain,
		);
		return Effect.raceFirst(works, isStopped);
	}
	function goesOn(round: number): Effect.Effect<void, never, R> {
		return Effect.gen(function* () {
			yield* hears;
			if (browser !== undefined && registry.get(talk).now._tag === "Using") {
				yield* Effect.forEach(runningIn(registry.get(talk)), (call) => uses(browser, call), { concurrency: "unbounded", discard: true });
				yield* change(resumed);
				yield* round < ROUNDS ? goesOn(round + 1) : Effect.void;
			}
		});
	}
	yield* goesOn(1).pipe(Effect.ensuring(change((now) => failed(now, CUT))));
});
