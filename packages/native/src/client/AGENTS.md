# The start on the phone

`startNative` is the one call that turns the web application into the installed one, and an application should not need to know the plugins behind it. It does by itself what every app needs, so it takes no options.

**A part** is what brings a plugin of its own: a module in `src/client/parts` that the phone's entry imports and hands over, and a key of the same name in the declaration. The types make the two lists agree, and the import that the application writes keeps every other part out of its bundle.

- An app works without its parts, so `startNative` starts each on its own, waits only a moment for what one does first and never fails with it.
- Screens use a module that imports no plugin and does nothing, or shows what the web shows, until the part starts. A fence keeps the parts and their plugins behind that line.
- Each part has its own plugin reference beside it, so an app without the part needs none of it in its stories.

**What reaches which bundle.** Only the modules for screens may reach a web build; everything else is imported from the phone's entry alone. `src/client/openShell.ts` knows only the plugins and the declaration, because an app whose client is not Platform's builds on it: it reaches no contract, session or React code, and a fence holds that.

**Every call to a plugin goes through a reference** such as `PhonePlugins`, so a story replaces the phone and nothing else.

**The area around the page** has the declaration's color for the launch alone, and follows the page afterwards: on an iPhone by itself, on Android through the small plugin in the generated `MainActivity`. That plugin also watches the tab bar for a tap on the selected tab, which the bar's own plugin reports only on an iPhone. The one in the generated `CapacitorView.swift` says the phone's own safe area, because from iOS 26 on the page reads it with the tab bar in it, and gives the bar's glass the page's theme while the page's media query keeps the phone's.
