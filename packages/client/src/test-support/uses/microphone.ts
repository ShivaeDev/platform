import { Effect } from "effect";
import { MicrophoneFailed } from "#test/uses/host/refusals.ts";

export const allowed = { yes: true };
const refused = Effect.suspend(() => (allowed.yes ? Effect.void : Effect.fail(new MicrophoneFailed())));
export const microphone = { start: refused, stop: Effect.as(refused, "audio") };
