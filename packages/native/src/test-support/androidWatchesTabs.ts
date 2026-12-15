import { Effect } from "effect";
import { activityOf } from "#test/mainActivity.ts";

// What of the tab bar the plugin watches on Android, and what it tells the page. The buttons have the delegate before and after a tap.
export const androidWatchesTabs = Effect.fn("NativeStory.androidWatchesTabs")(function* (root: string, id: string) {
	const { activity, plugin } = yield* activityOf(root, id);
	const asked = /@PluginMethod\s+public void watchTabs\(PluginCall call\) \{[\s\S]*?watchTabsOf\(bar\);/u.test(activity);
	const rebuilt = /onChildViewAdded\(View parent, View tab\) \{\s*watchTab\(tab, bar\.indexOfChild\(tab\)\);/u.test(activity);
	const told = /TYPE_VIEW_CLICKED && host\.isSelected\(\)\) \{\s*notifyListeners\("selectedTabTap", new JSObject\(\)\.put\("index", index\)\);/u;
	return {
		of: asked && rebuilt ? "every button the bar builds" : "nothing",
		on: plugin,
		tells: told.test(activity) ? "a tap on the selected tab" : "nothing",
	};
});
