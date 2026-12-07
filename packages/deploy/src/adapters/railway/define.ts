import { Effect } from "effect";
import { FetchHttpClient, type HttpClient } from "effect/http";
import { defineRailway as defineRailwayProgram, type RailwayContext, type RailwayProgram } from "railway/iac";

type RailwayProject = Parameters<RailwayProgram>[1];
type EffectRailwayProgram = (
	ctx: RailwayContext,
	project: RailwayProject,
) => Effect.Effect<ReturnType<RailwayProject>, unknown, HttpClient.HttpClient>;

export function defineRailway(program: EffectRailwayProgram): RailwayProgram {
	return defineRailwayProgram((ctx, project) => Effect.runPromise(program(ctx, project).pipe(Effect.provide(FetchHttpClient.layer))));
}
