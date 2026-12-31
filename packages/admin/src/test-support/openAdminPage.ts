import type { Effect } from "effect";
import { drawnBy } from "#test/drawnBy.ts";
import { pageByReact } from "#test/pageByReact.tsx";
import { pageByEffect } from "#test/ui/pageByEffect.ts";

export const openAdminPage = drawnBy === "react" ? pageByReact : pageByEffect;
export type OpenPage = Effect.Success<ReturnType<typeof openAdminPage>>;
