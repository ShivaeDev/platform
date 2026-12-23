import { createElement } from "react";
import { adminScreen } from "#client/adminApp.ts";
import { SignedInSessions } from "#client/SignedInSessions.tsx";
import { SessionsPage } from "#sessions/Page.ts";

export const sessionsScreen = adminScreen(SessionsPage, (client) => ({ component: () => createElement(SignedInSessions, { client }) }));
