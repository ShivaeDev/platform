# @shivaedev/feedback

This package carries what people say about an app to the person who runs it: a button and a dialog, a field on the crash screen, one quiet offer after presses that did nothing, and an inbox in the admin area. An application lists the module and places the button. Usage is in [README.md](./README.md).

The person who writes comes first. They read what goes along before they send it, and that is only names: pages by their pattern, commands by their name, the app's version. Nothing they typed elsewhere, no value, no identifier and no picture of the screen ever goes along, however useful it would be for finding the bug. Their words stay until their account is deleted. Next comes that nothing gets lost: the entry is stored with the request, and the mail about it is only a job that an app without a Mailer goes without. Then comes quiet: an offer that appears when nothing is wrong is worse than one that is missing.

The parts live where they are already: the crash and its report in `@shivaedev/react`, the steps in `@shivaedev/contract`, the errors and who may read them in `@shivaedev/admin`. This package only joins them. The stories run against a real host with PostgreSQL, because the words, the error they belong to and the mail meet only there. Follow the [root guidance](../../AGENTS.md) for shared conventions.
