import { accountPages } from "@shivaedev/account/accountPages.ts";
import { withAdmin } from "@shivaedev/admin/client/ui/withAdmin.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Failure } from "@shivaedev/kit/Failure.ts";
import { Loading } from "@shivaedev/kit/Loading.ts";
import { AppRoute } from "#client/AppRoute.ts";
import { api, client } from "#client/api.ts";
import { auth } from "#client/auth.ts";
import { noticeCard } from "#client/noticeCard.ts";
import { Shell } from "#client/Shell.ts";
import { signedOutLook } from "#client/signedOutLook.ts";
import { pages } from "#generated/client/pages.ts";

export const app = sessionApp(AppRoute, {
	auth,
	client,
	failure: (h, { message, ...failed }) => Failure(h, message, failed),
	loading: (h) => Loading(h),
	notices: {
		place:
			"fixed top-auto right-[calc(1rem+var(--safe-right))] bottom-[calc(1rem+var(--safe-bar-bottom))] left-[calc(1rem+var(--safe-left))] z-60 flex flex-col gap-2 sm:left-auto sm:w-96",
		view: noticeCard,
	},
	pages: { ...accountPages(AppRoute, signedOutLook), ...withAdmin(api, pages) },
	shell: (h, page) => Shell(h, { slots: { page } }),
});
