# @shivaedev/create-app

This package removes the copying and the dependency edits between choosing Platform and running a new app, and later between two versions of it. The command makes the app; the app owns its environment, its screens, its production configuration and its deployment.

`examples/starter` is the one source of the new app. It is packed into `template.json` at pack time, with the published versions that the starter records, so never check in a second template. Keep the interface to the folder and a few flags.

When goals conflict, the user's existing files come first, then a generated app that is proven against published packages, then a small command. An update never touches a migration that the app has, because its databases have run it.
