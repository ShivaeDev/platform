import { Effect, Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { layerLiveMemoryProtocol } from "#contract/liveMemoryProtocol.ts";

const Best = query("best", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.Number });
const Log = command("log", { invalidates: () => [] });
const Workouts = contract("workouts", { commands: [Log], queries: [Best] });
const Settings = contract("settings", { commands: [Log] });
const handlers = Workouts.application.toLayer({ "workouts.best": () => Effect.succeed(12), "workouts.log": () => Effect.void });
const saved = Settings.application.toLayer({ "settings.log": () => Effect.void });

layerLiveMemoryProtocol(Workouts, handlers);
layerLiveMemoryProtocol(Workouts.merge(Settings), handlers);
// A contract without queries has no live stream to lose.
layerLiveMemoryProtocol(Settings.application, saved);
// @ts-expect-error A bound query reads its results from the $changes stream that the application group leaves out.
layerLiveMemoryProtocol(Workouts.application, handlers);
// @ts-expect-error One contract's application group in a merge leaves that contract's queries without their stream.
layerLiveMemoryProtocol(Settings.merge(Workouts.application), handlers);
