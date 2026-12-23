import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { adminArea } from "#test/adminArea.tsx";

adminArea.it(
	"/admin sends each person to the first page they may open, the visitor to sign in and return, and anyone else sees that the page does not exist",
	[],
	function* ({ landsOn }) {
		yield* outcomes([
			["Ada at /admin", () => landsOn("Ada", "/admin"), "Every error at /admin/errors"],
			["Audrey at /admin", () => landsOn("Audrey", "/admin"), "Every user at /admin/users"],
			["Bob at /admin", () => landsOn("Bob", "/admin"), "Page not found at /admin"],
			["the visitor at /admin", () => landsOn("the visitor", "/admin"), "Sign in at /sign-in?returnTo=%2Fadmin"],
			["the visitor at one task", () => landsOn("the visitor", "/admin/tasks/7"), "Sign in at /sign-in?returnTo=%2Fadmin%2Ftasks%2F7"],
			["Audrey at the tasks", () => landsOn("Audrey", "/admin/tasks"), "Page not found at /admin/tasks"],
			["Audrey at one task", () => landsOn("Audrey", "/admin/tasks/7"), "Page not found at /admin/tasks/7"],
		]);
	},
);

adminArea.it(
	"the shell names the page Ada is on, links to the pages she may open and stays while she moves; Audrey's links only to the users",
	[],
	function* ({ follows, opens }) {
		const links = ["Errors", "Jobs", "Sessions", "Tasks", "Users"];
		yield* outcomes([
			["Ada opens one task", () => opens("Ada", "/admin/tasks/7"), { heading: "One task", links, title: "Task" }],
			["she follows Tasks", () => follows("Ada", "Tasks"), { heading: "Open tasks", links, sameShell: true, title: "Tasks" }],
			["she follows Users", () => follows("Ada", "Users"), { heading: "Every user", links, sameShell: true, title: "Users" }],
			["Audrey opens the users", () => opens("Audrey", "/admin/users"), { heading: "Every user", links: ["Users"], title: "Users" }],
		]);
	},
);

adminArea.it(
	"the app's own menu links each person to the admin pages they may open, and to none in an app without an admin area",
	[],
	function* ({ menuOf }) {
		const jobs = "Jobs at /admin/jobs";
		const tasks = "Tasks at /admin/tasks";
		const users = "Users at /admin/users";
		yield* outcomes([
			["Ada", () => menuOf("Ada"), ["Errors at /admin/errors", jobs, "Sessions at /admin/sessions", tasks, users]],
			["Otto", () => menuOf("Otto"), [jobs, tasks]],
			["Bob", () => menuOf("Bob"), []],
			["Ada without an admin area", () => menuOf("Ada", "an app without one"), []],
		]);
	},
);
