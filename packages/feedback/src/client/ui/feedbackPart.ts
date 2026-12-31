import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Component } from "effect/ui";
import type { AppPart } from "@shivaedev/client/ui/AppPart.ts";
import type { ForSignedIn, NeedsContract } from "@shivaedev/client/ui/needs.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { CrashFeedback } from "#client/ui/CrashFeedback.ts";
import { FeedbackWatch } from "#client/ui/FeedbackWatch.ts";

type Needs = AtomRegistry | Component.Shared<"Here"> | ForSignedIn | NeedsContract<"feedback"> | SendCommand;

// Asks somebody by itself where something is wrong: below the words about a page that broke, and once after presses that do nothing.
export const feedbackPart: AppPart<Needs> = {
	beside: (h) => FeedbackWatch(h, {}),
	besideCrash: (h, crash) => CrashFeedback(h, { props: { crash } }),
};
