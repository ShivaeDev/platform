import { Effect } from "effect";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { draftPersistence } from "@shivaedev/form/adapters/draftPersistence.ts";

export const browserPersistence = draftPersistence.pipe(Effect.provide(browserDraftStorage));
