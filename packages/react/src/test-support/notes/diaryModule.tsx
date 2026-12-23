import { createRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { clientModule } from "#client/module.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import { Diary, Me } from "#test/notes/Diary.ts";
import { ClientPage, DiaryPage } from "#test/notes/DiaryPage.tsx";

export function diaryModule({ shown }: AppParts) {
	return clientModule({ diary: Diary, me: Me }, () => ({
		routes: (root) => {
			const own = createRoute({ component: DiaryPage, getParentRoute: () => root, path: "/diary", staticData: { signedIn: true } });
			const client = createRoute({
				component: (): ReactElement => <ClientPage opened={client.useParams().name} shown={shown} />,
				getParentRoute: () => root,
				path: "/clients/$name",
				staticData: { signedIn: true },
			});
			return [own, client];
		},
	}));
}
