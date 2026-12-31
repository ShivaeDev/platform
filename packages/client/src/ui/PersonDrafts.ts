import { Context } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { DraftSession } from "#adapters/draftSession.ts";
import { openDrafts } from "#adapters/openDrafts.ts";
import { deviceStorage } from "#deviceStorage.ts";

// Where the forms of the person who is signed in keep typed text. A visitor has none, because the next one at this browser may be somebody else.
export const PersonDrafts = Context.Reference<DraftSession | undefined>("@shivaedev/client/PersonDrafts", { defaultValue: () => undefined });

// One for the page, so what one person leaves and what the next one types take turns.
export const pageDrafts = Atom.keepAlive(Atom.make((get) => openDrafts(get(deviceStorage))));
