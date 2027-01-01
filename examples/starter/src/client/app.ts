import { accountPages } from "@shivaedev/account/accountPages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { AppRoute } from "#client/AppRoute.ts";
import { client } from "#client/api.ts";
import { auth } from "#client/auth.ts";
import { Shell } from "#client/Shell.ts";
import { signedOutLook } from "#client/signedOutLook.ts";
import { pages } from "#generated/client/pages.ts";

export const app = sessionApp(AppRoute, {
	auth,
	client,
	pages: { ...accountPages(AppRoute, signedOutLook), ...pages },
	shell: (h, page) => Shell(h, { slots: { page } }),
});
