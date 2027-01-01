import type { Layer, Pipeable } from "effect";

export type ModuleLayer = Layer.Any & Pipeable.Pipeable;
export type Part<T, TKey extends PropertyKey> = T extends unknown ? (TKey extends keyof T ? Exclude<T[TKey], undefined> : never) : never;
export type LayerPart<T, TKey extends PropertyKey> = Extract<Part<T, TKey>, ModuleLayer>;
