import { Clock } from "effect";
import { Command } from "effect/ui";

export const ReadClock = Command.make("ReadClock", {}, () => Clock.currentTimeMillis);
