import * as Context from "effect/Context";
import { constVoid } from "effect/Function";

// A helper reads this when it has no `story.tell` of its own. Outside a story nobody listens.
export const StoryTell = Context.Reference<(line: string) => void>("@shivaedev/test-story/StoryTell", { defaultValue: () => constVoid });
