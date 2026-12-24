# @shivaedev/site

An app made for the phone looks lost on a computer: a thin column in an empty window. This package gives it a landing page that uses the width, made of plain React elements and one stylesheet, and leaves the phone as it is. For the signed-in screens, `@shivaedev/react` tells you [when somebody sits at a computer](https://github.com/ShivaeDev/platform/tree/main/packages/react#at-a-computer).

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

## Install

An application on `@shivaedev/platform` already has it. Anything else adds it with:

```sh
pnpm add @shivaedev/site react
```
