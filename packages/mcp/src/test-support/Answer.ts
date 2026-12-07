import { Schema } from "effect";

// Story tools answer this struct because Effect sends a plain string success as one text block without structuredContent, which callTool's schema cannot decode.
export const Answer = Schema.Struct({ text: Schema.String });
