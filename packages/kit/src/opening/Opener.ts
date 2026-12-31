import type { Html } from "effect/ui/html";

// Anything built on a button.
export type Opener<M, R = unknown> = Html.Element<M, R, Html.EventsOf<"button">, HTMLButtonElement, "button">;
