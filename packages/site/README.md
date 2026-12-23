# @shivaedev/site

An app made for the phone looks lost on a computer: a thin column in an empty window. This package gives it a landing page that uses the width, and a frame that shows the signed-in app at the size it was made for. Both are plain React elements and one stylesheet, without JavaScript of their own, and they leave the phone as it is.

```css
@import "tailwindcss";
@import "@shivaedev/site/site.css";
```

```tsx
import { Closing, Opening, Point, Points, SiteFooter, SiteHeader } from "@shivaedev/site/landing.ts";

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
					text="Write it down once and find it on every device."
					title="Notes that stay with you"
				/>
				<Points title="What it does">
					<Point picture={<img alt="" src="/front/share.svg" />} title="Share">
						Send a note to somebody you know.
					</Point>
				</Points>
				<Closing title="Start with one note">
					<a href="/sign-up">Create an account</a>
				</Closing>
			</main>
			<SiteFooter>
				<a href="/privacy">Privacy</a>
			</SiteFooter>
		</>
	);
}
```

Make this the component of a [marketing route](https://github.com/ShivaeDev/platform/tree/main/packages/react#a-page-that-is-there-before-javascript), and the build writes it as HTML.

| Piece   | On a phone                                | From 1024 px                                   |
| ------- | ----------------------------------------- | ---------------------------------------------- |
| Opening | Title, picture, text, actions             | The words on the left, the picture beside them |
| Points  | A list, each with its picture at the left | One row, each with its picture on top          |
| Closing | Title above its content                   | Title on the left, content on the right        |

## Give the pieces your look

They take the theme variables `--card`, `--border`, `--muted` and `--muted-foreground`, and the font of the page. For everything else pass a `className`: a utility class of yours always wins over the stylesheet. Reach the parts inside with a variant, and keep a change to one size with `max-lg:` or `lg:`:

```tsx
import { Point, Points } from "@shivaedev/site/landing.ts";

export function Promises() {
	return (
		<Points className="[&_h2]:font-black max-lg:px-6" title="What we promise">
			<Point picture={<span>1</span>} title="Yours">
				Nobody else reads your notes.
			</Point>
		</Points>
	);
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

- A bar that sticks to `top-0` belongs at `top-(--safe-top)`.
- A notice at `right-4` belongs at `right-[calc(1rem+var(--safe-right))]`.
- A sheet that floats on wide screens belongs at the lower edge again, with `lg:pointer-fine:bottom-0`.

## Install

An application on `@shivaedev/platform` already has it. Anything else adds it with:

```sh
pnpm add @shivaedev/site react
```
