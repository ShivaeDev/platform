import { Semaphore } from "effect";

const READS_AT_ONCE = 3;

// After a restart every open page asks for all notes at once. If the server held all those answers together, it would run out of memory, so only
// a few are read at the same time and the others wait for their turn.
export const initialize = Semaphore.make(READS_AT_ONCE);
