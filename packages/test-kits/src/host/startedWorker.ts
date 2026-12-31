import { Effect, type Layer, type Scope } from "effect";
import { type WorkerDescription, workerHost } from "@shivaedev/server/workerHost.ts";
import type { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { type StoryApp, type StoryProcess, type StoryProcessOptions, storyApp, storyProcess } from "#host/storyProcess.ts";

type Worker<TApp extends WorkerDescription> = ReturnType<typeof workerHost<TApp>>;

export function startedWorker<const TApp extends StoryApp & WorkerDescription>(
	app: TApp,
	options?: StoryProcessOptions,
): Effect.Effect<
	StoryProcess<Layer.Success<Worker<TApp>>>,
	Layer.Error<Worker<TApp>>,
	Layer.Services<Worker<TApp>> | PostgresTestDatabase | Scope.Scope
>;
export function startedWorker(
	app: StoryApp & WorkerDescription,
	{ env, replacements }: StoryProcessOptions = {},
): Effect.Effect<StoryProcess<never>, unknown, unknown> {
	return storyProcess(app, workerHost(storyApp(app, replacements)), env).pipe(Effect.withSpan("TestKits.startedWorker"));
}
