import { createElement } from "react";
import { adminScreen } from "#client/adminApp.ts";
import { JobsView } from "#client/JobsView.ts";
import { JobsPage } from "#jobs/Page.ts";

export const jobsScreen = adminScreen(JobsPage, (api) => ({ component: () => createElement(JobsView, { api }) }));
