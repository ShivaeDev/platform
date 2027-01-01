# Controls for a phone

The bar at the bottom of the screen, a microphone that listens, and a camera that reads barcodes.

## The bottom bar

`TabBar` is the bar of a phone. It holds links and buttons, each with its icon, its words and perhaps a `Badge`:

```ts
TabBar(h, "Sections").children(
	pageLink(h, AppRoute.TodayPage).children(CalendarIcon(h), "Today"),
	Dialog(h, "Log", { button: IconButton(h, "Log or ask", { icon: PlusIcon }) }, (close) => LogForm(h, { onDone: close })),
	pageLink(h, AppRoute.ChatsPage).children(ChatIcon(h), "Chats", unread > 0 && Badge(h, `${unread}`)),
);
```

- It lies over the bottom of the screen, so the page leaves room with `padding-bottom: var(--safe-bar-bottom)`. The `body` of an app from `create-app` has that.
- Read the number for a badge with [`asResult`](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#reading-in-a-part-of-a-page-or-a-menu), or the whole bar is missing while the query loads.
- A tab that only changes what the page shows is a `Button` with `aria-current="page"` where it is open.
- At a computer hide it with a class of yours and draw another menu.
- In an installed app the phone draws it, once the app has [the `tabBar` part of `native`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/tab-bar.md).

## Listen to somebody

`Recording` listens for as long as it is on the page, two minutes at most, so it belongs into a dialog. You draw the buttons, and `recorded` stops the microphone and gives what was said:

```ts
Dialog(h, "Say it", { button: IconButton(h, "Speak", { icon: MicIcon }) }, (close, closeAnd) =>
	Recording(h, (recorded) => [
		Button(h, "Delete", { variant: "ghost" }).on("click", close),
		Button(h, "Send", {
			onDone: ({ text }) => closeAnd(set({ said: text })),
			runs: send(() => Effect.map(recorded, (said) => send(api.assistant.transcribe, said))),
		}),
	]),
);
```

The command takes `Recorded` from `@shivaedev/kit/Recorded.ts` as its payload. In a story, `yield* fakeMicrophone` from `@shivaedev/test-kits/ui/adapters/fakeMicrophone.ts` in its `create` gives it a microphone that hears "two eggs".

## Scan a barcode

`BarcodeScanner` looks for the barcode of a product through the camera, for as long as it is on the page. Without a camera, or without a yes to it, it says so, so put a field for the number beside it:

```ts
Dialog(h, "Scan barcode", { button: Button(h, "Scan", { icon: ScanBarcodeIcon }) }, (_close, closeAnd) => [
	BarcodeScanner(h, "Point the camera at the barcode on the package.", { onFound: (code) => closeAnd(set({ code })) }),
	BarcodeForm(h),
]);
```

- **Run `pnpm add zxing-wasm`.** Safari and most computers cannot read a barcode without it, and there the scanner asks them to check their connection.
- The code is 8, 13 or 14 digits as text. An American code gets zeros in front up to 13 digits, so do the same to a number that somebody types, or it finds another product.
- In a story, `yield* fakeCamera` from `@shivaedev/test-kits/ui/adapters/fakeCamera.ts` is a camera, and `sees("5201054017395")` holds a product in front of it.

In an installed app, the app's declaration says [why it wants the camera or the microphone](https://github.com/ShivaeDev/platform/blob/main/packages/native/README.md#use-the-camera-and-the-microphone).
