# @shivaedev/site

An app made for the phone looks lost on a computer: a thin column in an empty window. This package gives it a landing page that uses the width, and a frame that shows the signed-in app at the size it was made for. Both are plain React elements and one stylesheet, and they leave the phone as it is.

```css
@import "tailwindcss";
@import "@shivaedev/site/site.css";
```

```tsx
import { Opening, Scene, SiteFooter, SiteHeader } from "@shivaedev/site/landing.ts";
import { Pen, Readers } from "#client/front/pictures.tsx";

export function Front() {
	return (
		<>
			<SiteHeader>
				<strong>Notes</strong>
				<a href="/sign-in">Sign in</a>
			</SiteHeader>
			<main>
				<Opening
					actions={<a href="/sign-up">Create an account</a>}
					picture={<img alt="A list of notes" src="/front/notes.webp" />}
					title="Notes that stay with you"
				/>
				<Scene picture={<Pen />} title="Write it." />
				<Scene picture={<Readers />} title="Share it." />
			</main>
			<SiteFooter>
				<a href="/privacy">Privacy</a>
			</SiteFooter>
		</>
	);
}
```

Make this the component of a [marketing route](https://github.com/ShivaeDev/platform/tree/main/packages/react#a-page-that-is-there-before-javascript), and the build writes it as HTML.

| Piece   | On a phone              | From 1024 px                                               |
| ------- | ----------------------- | ---------------------------------------------------------- |
| Opening | Title, picture, actions | The title and actions on the left, the picture beside them |
| Scene   | The whole width, 600 px | The whole width, as tall as the window up to 900 px        |

The pictures tell it: both take a title and no text, because a visitor looks before they read. A scene can go without the title too.

## Let a scene move

A scene plays once, when half of it is in the window. Draw the picture as it looks at the end, and start its animations from the scene's `data-scene`:

```css
@media (prefers-reduced-motion: no-preference) {
	[data-scene="waiting"] .pen {
		opacity: 0;
	}
	[data-scene="playing"] .pen {
		animation: write 1s both;
	}
}
```

It is `waiting` until it comes into view and `playing` from then on. In the HTML of the build and without JavaScript it is `still`, so the finished picture shows.

An `svg` as the picture fills the scene. Give it `preserveAspectRatio="xMidYMid slice"` and keep what matters in the middle, because a phone cuts off both sides.

## Give the pieces your look

They take the theme variables `--border`, `--muted` and `--muted-foreground`, and the font of the page. For everything else pass a `className`: a utility class of yours always wins over the stylesheet. Reach the parts inside with a variant, and keep a change to one size with `max-lg:` or `lg:`:

```tsx
import { Scene } from "@shivaedev/site/landing.ts";
import { Pen } from "#client/front/pictures.tsx";

export function Write() {
	return <Scene className="bg-secondary max-lg:h-120 [&_h2]:font-black" picture={<Pen />} title="Write it." />;
}
```

Leave a piece out when you have nothing to say in it.

## Frame the signed-in app

Render `AppFrame` once, in the layout around every signed-in page:

```tsx
import type { ReactNode } from "react";
import { AppFrame } from "@shivaedev/site/AppFrame.ts";

export function SignedIn({ children }: { readonly children: ReactNode }) {
	return (
		<>
			{children}
			<AppFrame className="bg-secondary" />
		</>
	);
}
```

A window of at least 1024 px with a mouse then shows the app 512 px wide between rounded edges, with the background you gave the frame around it. Phones, tablets and the installed phone app show no frame. The window still scrolls, so the wheel works everywhere and going back finds the same place.

The frame sets `--safe-top`, `--safe-right`, `--safe-bottom` and `--safe-left` of [`@shivaedev/native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#what-your-screens-have-to-do), so a page that keeps clear of a phone's edges fits already. Import `site.css` after `@shivaedev/native/safe-area.css`. What is fixed or sticky counts from the window, so look at these once:

- A bar that sticks to `top-0` belongs at `top-(--safe-top)`, at every width, because a phone has its clock there.
- A notice at `right-4` belongs at `right-[calc(1rem+var(--safe-right))]`.
- A sheet that floats on wide screens belongs at the lower edge again, with `lg:pointer-fine:bottom-0`.

## Install

An application on `@shivaedev/platform` already has it. Anything else adds it with:

```sh
pnpm add @shivaedev/site react
```
