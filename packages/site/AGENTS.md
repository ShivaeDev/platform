# @shivaedev/site

Make an app that was built for the phone look at home on a computer: the pieces of its landing page and the frame around its signed-in pages. The apps bring words, pictures and colors; this package brings the layout.

When goals conflict, the phone comes first: an app that adds these pieces must be able to keep its phone pages exactly as they are. Then comes less code. Layout is CSS in `site.css` and the components only name the parts, so the pieces render on the server and in the prerendered build. The one thing JavaScript does is tell a `Scene` that it came into view, because CSS cannot start an animation on that in every browser. Then comes the look on a wide window.

The landing pieces stay in the `components` layer, so a utility class of the app wins and no piece needs an option for a color, a size or a gap. Add a piece when two apps need it. The frame lies over the page instead of around it, because a scrolling box around the app would break going back, the wheel beside the app and everything that is fixed to the window.

A DOM without layout proves nothing here, so the stories open real pages in Chromium. CI runs them in the merge queue. Look at a page you changed yourself at phone size, at 1440x900 and in one wide, low window. See the [README](README.md) for usage and the [root guidance](../../AGENTS.md) for repository rules.
