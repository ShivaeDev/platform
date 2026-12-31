import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

// A Lucide icon, or a picture of the app's own.
export type Icon = <M>(h: Html.H<M>) => View.Content<M>;
