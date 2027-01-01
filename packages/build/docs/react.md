# Build a React app

An app on Effect UI, such as a new one, needs nothing from this page. An app on React adds `react()` from `@vitejs/plugin-react` to the list in `vite.config.ts`, and what follows.

## The list of modules

Every exported `clientModule(...)` from [`@shivaedev/react`](https://github.com/ShivaeDev/platform/tree/main/packages/react#readme), which belongs in the module's `client/module.tsx`, joins `src/generated/client/modules.ts`, and your app passes the list on once:

```ts
import { clientApp } from "@shivaedev/react/client/app.ts";
import { modules } from "#generated/client/modules.ts";

export const clientModules = clientApp(modules);
```

Its `adminScreen(...)`s join `src/generated/client/adminScreens.ts` for the [admin area](https://github.com/ShivaeDev/platform/blob/main/packages/admin/docs/react.md#add-the-area) in the same way.

## Prerendered pages

Mark [the route](https://github.com/ShivaeDev/platform/tree/main/packages/react#a-page-that-is-there-before-javascript) and export the finished pages from `src/client/prerender.ts`:

```ts
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { prerenderPages } from "@shivaedev/react/client/prerender.ts";
import { routing } from "#client/routing.tsx";
import { modules } from "#generated/client/modules.ts";

export const prerender = prerenderPages(modules, { ...routing, auth: makeAuth().actions });
```

## The picture of a shared link

For a look of your own on every page, pass one component, and every page's picture is drawn with it:

```tsx
import type { SharePictureProps } from "@shivaedev/react/client/SharedWords.ts";

export function SharePicture({ description, title }: SharePictureProps) {
	return (
		<div className="bg-primary text-primary-foreground flex h-full w-full flex-col justify-between p-16">
			<Mark />
			<div className="text-7xl font-bold">{title}</div>
			<div className="text-3xl">{description}</div>
		</div>
	);
}

export const prerender = prerenderPages(modules, { ...routing, auth: makeAuth().actions, picture: SharePicture });
```

It is 1200 by 630 pixels and has your stylesheet's colors, classes and fonts. It is drawn by [satori](https://github.com/vercel/satori) and not by a browser, so an element with several children needs `flex`, a component uses no hooks, and a variable font shows its regular weight. For words that only the picture and the preview should have, give the route an `og:title` or `og:description` in its `head`. A route with its own `og:image`, written with its whole address, gets no other picture.

## The preview of an invitation

Mark a route whose address carries a code, and its links say that they are an invitation:

```tsx
createRoute({
	component: Join,
	getParentRoute: () => root,
	head: () => ({ meta: [{ title: "You are invited" }, { content: "Open the link to join.", name: "description" }] }),
	path: "/join/$code",
	staticData: { invitation: true, signedIn: true },
});
```

Everybody who gets the link sees the preview, so it is the same for every code: a `head` that reads the code or loaded data fails the build. A visitor who opens the address sees the page to sign up, and somebody who is signed in sees the app.
