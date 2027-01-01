import { Clock } from "effect";
import { Command } from "effect/ui";

// The time of this browser, in milliseconds since 1970. An update of an Effect UI component is pure, so it gets the time through a command.
export const ReadClock = Command.make("ReadClock", {}, () => Clock.currentTimeMillis);
