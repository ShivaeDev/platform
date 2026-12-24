import { createElement } from "react";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { CrashFeedback } from "#client/CrashFeedback.tsx";
import { FeedbackWatch } from "#client/FeedbackWatch.tsx";
import { Feedback } from "#generated/Feedback.ts";

export const feedbackModule = clientModule({ feedback: Feedback }, (_, { runtime }) => ({
	crashed: CrashFeedback,
	overlays: [createElement(FeedbackWatch, { key: "feedback", runtime })],
}));
