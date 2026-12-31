import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { feedbackPart } from "#client/ui/feedbackPart.ts";
import { SendFeedback } from "#client/ui/SendFeedback.ts";
import { Feedback } from "#generated/Feedback.ts";

const routes = Route.union({ Home: Route.make("/"), Missing: Route.make("/*"), SignIn: Route.make("/sign-in") });
const Missing = page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" });
const SignIn = page("/sign-in", { title: "Sign in", view: (h, { title }) => h.main(h.h1(title)), who: "signedOut" });
const Home = page("/", { title: "Home", view: (h, { title }) => h.main(h.h1(title)), who: "signedIn" });
const Asks = page("/", { title: "Home", view: (h) => h.main(SendFeedback(h, Button(h, "Send feedback"))), who: "signedIn" });
const auth = makeAuth();
const { client } = connect({ feedback: Feedback });
const none = connect({}).client;

export const works = sessionApp(routes, { auth, client, pages: { Home: Asks, Missing, SignIn }, parts: [feedbackPart] });

export const noContract = sessionApp(routes, {
	auth,
	// @ts-expect-error the contract that the button sends to is not named
	client: none,
	pages: { Home: Asks, Missing, SignIn },
});

export const noContractForPart = sessionApp(routes, {
	auth,
	// @ts-expect-error the contract that the part sends to is not named
	client: none,
	pages: { Home, Missing, SignIn },
	parts: [feedbackPart],
});

// @ts-expect-error visitors cannot send feedback
export const forVisitors = page("/", { title: "Home", view: (h) => h.main(SendFeedback(h, Button(h, "Send"))), who: "anybody" });

// @ts-expect-error nothing opens the form
export const noButton = page("/", { title: "Home", view: (h) => h.main(SendFeedback(h)), who: "signedIn" });
