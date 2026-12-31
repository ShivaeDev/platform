import { createMemoryHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { adminApp, adminScreen } from "#client/adminApp.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { homeModule } from "#test/homeModule.tsx";
import { NotFound } from "#test/NotFound.tsx";
import { tasksScreen } from "#test/tasksScreen.tsx";
import { UsersPage } from "#users/Page.ts";

const errorsScreen = adminScreen(ErrorsPage, { component: () => <h2>Every error</h2> });
const jobsScreen = adminScreen(JobsPage, { component: () => <h2>Every job</h2> });
const usersScreen = adminScreen(UsersPage, {
	component: () => <h2>Every user</h2>,
	detail: { component: () => <h2>One user</h2> },
});
const overviewScreen = adminScreen(OverviewPage, { component: () => <h2>Every number</h2> });
const adminModule = adminApp({ screens: [usersScreen, overviewScreen, tasksScreen, jobsScreen, errorsScreen] });

export const areaByReact = Effect.fnUntraced(function* (auth: VisitorAuth, path: string, hasArea: boolean) {
	const app = clientApp(hasArea ? [homeModule, adminModule] : [homeModule], { url: "memory://admin-area" });
	const history = createMemoryHistory({ initialEntries: [path] });
	const { container } = yield* render(<SessionApp app={app} auth={auth.actions} history={history} notFound={NotFound} session={auth.session} />);
	return { container, history };
});
