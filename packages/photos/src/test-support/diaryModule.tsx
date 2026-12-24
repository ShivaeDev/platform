import { createRoute } from "@tanstack/react-router";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { Diary } from "#generated/test-support/Diary.ts";
import { DiaryPage } from "#test/DiaryPage.tsx";

export const diaryModule = clientModule({ diary: Diary }, () => ({
	routes: (root) => [createRoute({ component: DiaryPage, getParentRoute: () => root, path: "/", staticData: { signedIn: true } })],
}));
