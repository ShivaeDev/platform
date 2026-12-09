import { Effect } from "effect";
import { unavailable } from "#failure.ts";

export const loadSdk = Effect.tryPromise({ catch: unavailable, try: () => import("@earendil-works/pi-coding-agent") });
