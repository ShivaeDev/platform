import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { InboxPage } from "#admin/InboxPage.ts";
import { AboutError } from "#client/admin/AboutError.tsx";
import { InboxView } from "#client/admin/InboxView.tsx";

export const feedbackScreen = adminScreen(InboxPage, () => ({ besideError: AboutError, component: InboxView }));
