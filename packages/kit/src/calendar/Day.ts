import type { Brand } from "effect";

// `Day` and `Days` of `@shivaedev/identity`, known by their brands, so the kit needs no package for them.
export type Day = Brand.Branded<string, "@shivaedev/identity/Day">;
export type Days = Brand.Branded<{ readonly from: Day; readonly to: Day }, "@shivaedev/identity/Days">;
