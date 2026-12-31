import { page } from "@shivaedev/client/ui/page.ts";

// Where people land once they are signed in. Visitors see the landing page at the same address.
export const HomePage = page("/", {
	title: "Home",
	view: (h, { session }) =>
		h.main
			.class("mx-auto w-full max-w-2xl space-y-4 px-4 py-6 sm:px-6 sm:py-12")
			.children(
				h.h1.class("text-3xl font-semibold tracking-tight").children(`Hello ${session.user.name}`),
				h.p.class("text-muted-foreground").children("[Placeholder] What people see first when they open your app."),
			),
	who: "signedIn",
});
