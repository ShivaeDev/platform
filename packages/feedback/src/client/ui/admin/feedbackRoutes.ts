import { Route } from "effect/ui";
import { InboxPage } from "#admin/InboxPage.ts";

// The address of the inbox in the admin area, for the app's `Route.union`.
export const feedbackRoutes = { AdminFeedbackPage: Route.make(InboxPage.path) };
