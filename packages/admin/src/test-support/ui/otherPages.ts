import { page } from "@shivaedev/client/ui/page.ts";

export const MissingPage = page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" });

export const SignInPage = page("/sign-in", { title: "Sign in", view: (h, { title }) => h.main(h.h1(title)), who: "signedOut" });
