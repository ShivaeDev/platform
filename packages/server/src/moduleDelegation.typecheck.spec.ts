import { Effect, type Layer } from "effect";
import { expectTypeOf } from "vitest";
import { appModules } from "#appModules.ts";
import { coachingModule, coachingWithoutRule } from "#test/notes-app/journal.ts";
import { webHost } from "#webHost.ts";

const web = Effect.succeed({ policy: "loopback" } as const);
const served = webHost({ database: { settings: {} }, modules: appModules([coachingModule]) }, web);
const forgotten = webHost({ database: { settings: {} }, modules: appModules([coachingWithoutRule]) }, web);
expectTypeOf<Layer.Services<typeof served>>().toEqualTypeOf<never>();
expectTypeOf<Layer.Services<typeof forgotten>>().toEqualTypeOf<"@shivaedev/server/test/notes-app/CoachDelegation">();
