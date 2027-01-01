# Stories about a React page

For an app that still draws with React. New apps draw with Effect UI, and their kits need nothing from this page. Everything that a story does on the page is in [Screens](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md). A whole app opens with [`openedApp`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/react.md).

## Render a single component

Install `happy-dom`, `react`, `react-dom`, `@effect/atom-react` and their types.

```tsx
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { screenSync } from "@shivaedev/contract/screenSync.ts";
import { ConnectionProvider } from "@shivaedev/react/client/useConnectionStatus.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

const view = yield* render(
	<ConnectionProvider client={client}>
		<NotesPage />
	</ConnectionProvider>,
);

const screen = screenDriver({
	act: reactAct,
	activity: activityScreenSignal(clientActivity(client)),
	root: view.container,
	sync: screenSync(client, view.registry),
	tell: story.tell,
});
```

`render` attaches a React root with its own atom registry and unmounts it when the story ends. `view.render(node)` renders again into the same root, and `view.unmount` removes it in the middle of a story.

Make the client with `runtime: yield* storyRuntime` from `@shivaedev/test-story/client/storyRuntime.ts`, so its retries and timers follow the story's clock.

`settle()` does not know that a page's code is still loading. After a click to a page behind `lazyRouteComponent`, wait for something on that page with `find`.

## Errors in the console

A page story fails when it logs a console error, a React warning included. Fix the warning.

When an error is the point of the story, declare it: `yield* expectCaughtError(matches)` from `@shivaedev/test-story/server/consoleErrorGuard.ts` returns the handler for the root's `onCaughtError`. The story then fails when that error does not come.

Two cases need a wrapper, or React warns:

- A step outside the driver that changes what React shows runs in `act(effect)` from `@shivaedev/test-story/client/adapters/react.ts`.
- A kit that also renders the server's HTML in the same process wraps that in `inServerRender(effect)` from `@shivaedev/test-story/server/domDocument.ts`.
