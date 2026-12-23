import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { type DevelopmentOptions, development } from "#developmentHosts.ts";

export function runDevelopment(options: DevelopmentOptions): void {
	NodeRuntime.runMain(development(options).pipe(Effect.provide(NodeServices.layer)));
}
