import type { NativeApp, PartName } from "#NativeApp.ts";
import type { Push } from "#Push.ts";

type Parts = Required<NonNullable<NativeApp["parts"]>>;

// A declaration whose type still says which parts it names, so the phone's entry has to start exactly those, and which looks and sounds the
// push part has, so that a message can only name one of them.
export type DeclaredApp<TPart extends PartName, TPush extends Push = Push> = Omit<NativeApp, "parts"> & {
	// TypeScript finds the type of the push part only where it stands alone.
	readonly parts?: { readonly [TName in TPart]: TName extends "push" ? object : Parts[TName] } & { readonly push?: TPush };
};
