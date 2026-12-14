import type { NativeApp, PartName } from "#NativeApp.ts";

type Parts = Required<NonNullable<NativeApp["parts"]>>;

// A declaration whose type still says which parts it names, so the phone's entry has to start exactly those.
export type DeclaredApp<TPart extends PartName> = Omit<NativeApp, "parts"> & { readonly parts?: { readonly [TName in TPart]: Parts[TName] } };
