import { Effect } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";

export const appOrigin = Effect.map(publicOrigin, ({ origin }) => origin);
