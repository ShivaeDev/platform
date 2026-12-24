import type { SessionRouting } from "@shivaedev/react/client/sessionRouter.ts";
import { Home } from "#client/Home.tsx";
import { Notices } from "#client/Notices.tsx";
import { Shell } from "#client/Shell.tsx";

export const routing = {
	home: Home,
	notices: Notices,
	shell: Shell,
} satisfies SessionRouting;
