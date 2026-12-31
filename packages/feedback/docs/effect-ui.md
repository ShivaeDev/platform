# Feedback on Effect UI

An app on [Effect UI](https://github.com/ShivaeDev/platform/tree/main/packages/client#open-an-app-on-effect-ui) names two contracts and one part, and has a page for the inbox. The server's side is [the same registration](https://github.com/ShivaeDev/platform/tree/main/packages/feedback#readme) as for React.

```ts
// src/client/api.ts
import { Feedback } from "@shivaedev/feedback/generated/Feedback.ts";
import { Inbox } from "@shivaedev/feedback/generated/Inbox.ts";

export const { api, client } = connect({ feedback: Feedback, inbox: Inbox, notes: Notes });
```

```ts
// src/client/app.ts
import { feedbackPart } from "@shivaedev/feedback/client/ui/feedbackPart.ts";

export const app = sessionApp(AppRoute, {
	auth,
	client,
	pages,
	parts: [feedbackPart],
});
```

The inbox is a page of the [admin area](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#admin-pages), and what people wrote about an error stands beside it on the Errors page:

```ts
// src/client/admin/FeedbackPage.ts
import { FeedbackInbox } from "@shivaedev/feedback/client/ui/admin/FeedbackInbox.ts";

export const FeedbackPage = page("/admin/feedback", { title: "Feedback", view: (h) => FeedbackInbox(h), who: ReadErrors });

// src/client/admin/ErrorsPage.ts
import { ErrorList } from "@shivaedev/admin/client/ui/ErrorList.ts";
import { AboutError } from "@shivaedev/feedback/client/ui/admin/AboutError.ts";

export const ErrorsPage = page("/admin/errors", {
	title: "Errors",
	view: (h) => ErrorList(h, { beside: AboutError }),
	who: ReadErrors,
});
```

`feedbackPart` asks by itself: below a page that broke, and once when somebody presses something four times and nothing happens. **Without it the app compiles, and nobody is asked.**

## Place the button

`SendFeedback` opens the form from any button or row of the [kit](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme), for example in a menu:

```ts
import { SendFeedback } from "@shivaedev/feedback/client/ui/SendFeedback.ts";

SendFeedback(h, ListRow(h, "Send feedback", { icon: MessageIcon }));
```

It belongs on pages for people who are signed in. Text that somebody has typed and not sent is there when they open the form again.
