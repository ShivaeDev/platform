# @shivaedev/platform

The entry point that an app installs to get the whole framework: a manifest and no code.

1. **No code here, ever.** What seems to belong here belongs in one of the packages; when two need it, it becomes a package of its own.
2. **Only apps depend on platform.** Libraries and published tools declare the packages they import, because the hoist setting is the app's.
3. **The dependency list is every published package that runs inside an app.** Tools and test packages stay out. `manifests/platform-shell` checks this.
