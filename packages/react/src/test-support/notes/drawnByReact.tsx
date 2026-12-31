import { createMemoryHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { StrictMode } from "react";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { type ClientApp, clientApp } from "#client/app.ts";
import { confirmEmailPage } from "#client/confirmEmailPage.ts";
import { App } from "#test/notes/App.tsx";
import { accountModule } from "#test/notes/accountModule.tsx";
import { ConfirmFrame } from "#test/notes/ConfirmFrame.tsx";
import { diaryModule } from "#test/notes/diaryModule.tsx";
import type { Drawing } from "#test/notes/drawing.ts";
import { marketingModule } from "#test/notes/marketingModule.tsx";
import { notesModule } from "#test/notes/module.tsx";
import { routing } from "#test/notes/routing.tsx";
import { sentPage } from "#test/notes/sentPage.tsx";

export const drawnByReact = Effect.fnUntraced(function* ({ auth, device, early, parts, path, runtime, socket, work }: Drawing) {
	const marketed = parts.own.has("marketing pages");
	const modules = [
		accountModule(parts),
		notesModule(parts),
		diaryModule(parts),
		confirmEmailPage({ frame: ConfirmFrame }),
		...(marketed ? [marketingModule] : []),
	];
	const made = clientApp(modules, socket);
	const app: ClientApp = {
		...made,
		connect: (session: unknown, registry: AtomRegistry) => {
			const connection = made.connect(session, registry);
			work.connected(connection, registry);
			return connection;
		},
	};
	const noticeCorner = `notices-${crypto.randomUUID()}`;
	const routes = routing({ noticeCorner, parts, runtime });
	const sent = marketed ? yield* sentPage(modules, { ...routes, auth }, path, early) : undefined;
	const history = createMemoryHistory({ initialEntries: [path] });
	const shows = sent?.shows ?? render;
	const view = yield* shows(
		<StrictMode>
			<App app={app} auth={auth} history={history} routes={routes} storage={device} />
		</StrictMode>,
		parts.onCaughtError === undefined ? undefined : { onCaughtError: parts.onCaughtError },
	);
	return {
		act: reactAct,
		announced: () => document.querySelector("[data-opened-page]")?.textContent,
		history,
		isCornerBehind: () => false,
		noticesIn: () => document.querySelector(`.${noticeCorner}`),
		sent,
		view,
	};
});
