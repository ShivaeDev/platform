import type { Layer, Pipeable } from "effect";

// These types stand alone, because an app without jobs or a database reads them and has none of the optional packages the others name.
export type ModuleLayer = Layer.Any & Pipeable.Pipeable;
export type Part<T, TKey extends PropertyKey> = T extends unknown ? (TKey extends keyof T ? Exclude<T[TKey], undefined> : never) : never;
export type LayerPart<T, TKey extends PropertyKey> = Extract<Part<T, TKey>, ModuleLayer>;
