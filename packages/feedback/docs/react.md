# Feedback in a React app

The [registration on the server](https://github.com/ShivaeDev/platform/tree/main/packages/feedback#readme) is the same as for Effect UI. The client needs `react`, `@effect/atom-react`, `@shivaedev/react` and `@tanstack/react-router`, and names two modules:

```ts
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { feedbackScreen } from "@shivaedev/feedback/client/admin/feedbackScreen.ts";
import { feedbackModule } from "@shivaedev/feedback/client/feedbackModule.ts";
import { adminScreens } from "#generated/client/adminScreens.ts";
import { modules } from "#generated/client/modules.ts";

export const appModules = [...modules, feedbackModule, adminApp({ screens: [...adminScreens, feedbackScreen] })] as const;
```

The crash page and the inbox at `/admin/feedback` are there. For the question after four quick presses, your shell has to show the modules' [`overlays`](https://github.com/ShivaeDev/platform/tree/main/packages/react#start-the-app).

## Place the button

```tsx
import { FeedbackButton } from "@shivaedev/feedback/client/FeedbackButton.ts";

export function AccountMenu() {
	return <FeedbackButton className="rounded-md border px-4">Send feedback</FeedbackButton>;
}
```

It is an ordinary button with your classes and your text, and it opens the dialog. Put it where a signed-in person looks for help. The dialog uses the colours of [the app's theme](https://github.com/ShivaeDev/platform/tree/main/packages/build#readme).
