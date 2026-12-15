import type { Effect, Scope } from "effect";
import type { openShell } from "#client/openShell.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";

export type PhoneShell = Effect.Success<ReturnType<typeof openShell>>;

// One optional part of the installed app. Its module is the only one that imports the part's plugin, so an app that never imports the
// module ships none of it. Its start may run for as long as the app does, because nothing waits for it. Its first step runs before the app
// connects to anything or draws, and the start waits for it, but only for a moment and never for its success.
export interface PhonePart<TName extends PartName> {
	readonly first?: (app: NativeApp) => Effect.Effect<void, unknown>;
	readonly name: TName;
	readonly start: (app: NativeApp, shell: PhoneShell) => Effect.Effect<void, unknown, Scope.Scope>;
}

// Exactly the parts the declaration names: one that is missing or too many does not compile.
export type PhoneParts<TPart extends PartName> = [TPart] extends [never]
	? readonly []
	: readonly [parts: { readonly [TName in TPart]: PhonePart<TName> }];
