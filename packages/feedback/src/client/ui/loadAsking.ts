import { loadCode } from "@shivaedev/client/ui/loadCode.ts";

// A form and a dialog are an eighth of what a small app loads first, and hardly anybody is ever asked.
export const loadAsking = loadCode({ load: () => import("#client/ui/asking.ts") });
