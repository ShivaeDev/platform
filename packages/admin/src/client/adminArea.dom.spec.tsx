import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { adminArea } from "#test/adminArea.tsx";

adminArea.it(
	"/admin sends each person to the first page they may open, the visitor to sign in and return, and anyone else sees that the page does not exist",
	[],
	function* ({ landsOn }) {
		yield* outcomes([
			["Ada at /admin", () => landsOn("Ada", "/admin"), "Overview: Every number at /admin/overview"],
			["Audrey at /admin", () => landsOn("Audrey", "/admin"), "People: Every user at /admin/users"],
			["Bob at /admin", () => landsOn("Bob", "/admin"), "Page not found at /admin"],
			["the visitor at /admin", () => landsOn("the visitor", "/admin"), "Sign in at /sign-in?returnTo=%2Fadmin"],
			["the visitor at one task", () => landsOn("the visitor", "/admin/tasks/7"), "Sign in at /sign-in?returnTo=%2Fadmin%2Ftasks%2F7"],
			["Audrey at the tasks", () => landsOn("Audrey", "/admin/tasks"), "Page not found at /admin/tasks"],
			["Audrey at one task", () => landsOn("Audrey", "/admin/tasks/7"), "Page not found at /admin/tasks/7"],
		]);
	},
);

adminArea.it(
	"the frame names the page Ada is on, links to the pages she may open and stays while she moves; Audrey's links only to the users",
	[],
	function* ({ follows, opens }) {
		const links = ["Overview", "People", "Tasks", "Errors", "Jobs", "Sessions"];
		yield* outcomes([
			["Ada opens one task", () => opens("Ada", "/admin/tasks/7"), { heading: "Task: One task", links }],
			["she follows Tasks", () => follows("Ada", "Tasks"), { heading: "Tasks: Open tasks", links, sameShell: true }],
			["she follows People", () => follows("Ada", "People"), { heading: "People: Every user", links, sameShell: true }],
			["Audrey opens the users", () => opens("Audrey", "/admin/users"), { heading: "People: Every user", links: ["People"] }],
		]);
	},
);

adminArea.it(
	"the app's own menu links each person to the admin pages they may open, and to none in an app without an admin area",
	[],
	function* ({ menuOf }) {
		const jobs = "Jobs at /admin/jobs";
		const tasks = "Tasks at /admin/tasks";
		const users = "People at /admin/users";
		yield* outcomes([
			["Ada", () => menuOf("Ada"), ["Overview at /admin/overview", users, tasks, "Errors at /admin/errors", jobs, "Sessions at /admin/sessions"]],
			["Otto", () => menuOf("Otto"), [tasks, jobs]],
			["Bob", () => menuOf("Bob"), []],
			["Ada without an admin area", () => menuOf("Ada", "an app without one"), []],
		]);
	},
);
