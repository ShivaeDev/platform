import { Context } from "effect";
import type { DraftSession } from "#adapters/draftSession.ts";

// Where the forms of the person who is signed in keep typed text. A visitor has none, because the next one at this browser may be somebody else.
export const PersonDrafts = Context.Reference<DraftSession | undefined>("@shivaedev/client/PersonDrafts", { defaultValue: () => undefined });
