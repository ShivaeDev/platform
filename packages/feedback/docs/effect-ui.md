# Feedback on Effect UI

An app on [Effect UI](https://github.com/ShivaeDev/platform/tree/main/packages/client#open-an-app-on-effect-ui) names two contracts, one part and the pages of the inbox. The server's side is [the same registration](https://github.com/ShivaeDev/platform/tree/main/packages/feedback#readme) as for React.

```ts
// src/client/api.ts
import { Feedback } from "@shivaedev/feedback/generated/Feedback.ts";
import { Inbox } from "@shivaedev/feedback/generated/Inbox.ts";

export const { api, client } = connect({ feedback: Feedback, inbox: Inbox, notes: Notes });
```

```ts
// src/client/app.ts
import { feedbackPages } from "@shivaedev/feedback/client/ui/admin/feedbackPages.ts";
import { feedbackPart } from "@shivaedev/feedback/client/ui/feedbackPart.ts";

export const app = sessionApp(AppRoute, {
	auth,
	client,
	pages: withAdmin(api, { ...feedbackPages, Home, Missing, SignIn }),
	parts: [feedbackPart],
});
```

Add `...feedbackRoutes` from `@shivaedev/feedback/client/ui/admin/feedbackRoutes.ts` to your `Route.union`.

`feedbackPart` asks by itself: below a page that broke, and once when somebody presses something four times and nothing happens. **Without it the app compiles, and nobody is asked.** `feedbackPages` brings the inbox at `/admin/feedback`, and shows on the Errors page what people wrote about each error.

## Place the button

`SendFeedback` opens the form from any button or row of the [kit](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme), for example in a menu:

```ts
import { SendFeedback } from "@shivaedev/feedback/client/ui/SendFeedback.ts";

SendFeedback(h, ListRow(h, "Send feedback", { icon: MessageIcon }));
```

It belongs on pages for people who are signed in. Text that somebody has typed and not sent is there when they open the form again.
