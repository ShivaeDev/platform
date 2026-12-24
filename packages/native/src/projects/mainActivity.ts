import { NATIVE_PAGE } from "#nativePage.ts";
import type { ProjectPart } from "#projects/Part.ts";

// The area around the page, which an older WebView leaves free for the system's bars, belongs to Android's window. The page says its color
// through the NativePage plugin, and the launch screen stays until it did, so nobody sees the page inside the launch screen's color.
// Capacitor paints the window in the theme's color again whenever the phone's configuration changes, so the page's color follows it. The
// plugin of the tab bar builds its buttons anew on every tap and tells the page only of one that selects another tab, so the page has the
// buttons watched for a tap on the selected one. The delegate hears of every click, a screen reader's too, and takes none from the plugin.
export function mainActivity(id: string, parts: readonly ProjectPart[]): string {
	const plugins = ["NativePage", ...parts.flatMap(({ android }) => android?.pagePlugins ?? [])];
	return `package ${id};

import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.accessibility.AccessibilityEvent;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

public class MainActivity extends BridgeActivity {
    private static final long LAUNCH_LIMIT_MILLIS = 3000;

    private Integer background;
    private boolean dark;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        long latest = SystemClock.uptimeMillis() + LAUNCH_LIMIT_MILLIS;
        SplashScreen.installSplashScreen(this).setKeepOnScreenCondition(() -> background == null && SystemClock.uptimeMillis() < latest);
${plugins.map((name) => `        registerPlugin(${name}.class);`).join("\n")}
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        paint();
    }

    // Android 14 and older draw the bars in a color of their own, and newer versions ignore it.
    @SuppressWarnings("deprecation")
    private void paint() {
        if (background == null) {
            return;
        }
        Window window = getWindow();
        View decor = window.getDecorView();
        decor.setBackgroundColor(background);
        getBridge().getWebView().setBackgroundColor(background);
        window.setStatusBarColor(background);
        window.setNavigationBarColor(background);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, decor);
        bars.setAppearanceLightStatusBars(!dark);
        bars.setAppearanceLightNavigationBars(!dark);
    }

    @CapacitorPlugin(name = "${NATIVE_PAGE}")
    public static class NativePage extends Plugin {
        @PluginMethod
        public void show(PluginCall call) {
            MainActivity activity = (MainActivity) getActivity();
            int background = Color.parseColor(call.getString("background"));
            boolean dark = Boolean.TRUE.equals(call.getBoolean("dark"));
            activity.runOnUiThread(() -> {
                activity.background = background;
                activity.dark = dark;
                activity.paint();
                call.resolve();
            });
        }

        @PluginMethod
        public void share(PluginCall call) {
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, call.getString("text"));
            send.putExtra(Intent.EXTRA_TITLE, call.getString("title"));
            getActivity().startActivity(Intent.createChooser(send, null));
            call.resolve();
        }

        @PluginMethod
        public void watchTabs(PluginCall call) {
            getActivity().runOnUiThread(() -> {
                ViewGroup bar = tabBarIn(getActivity().getWindow().getDecorView());
                if (bar != null) {
                    watchTabsOf(bar);
                }
                call.resolve();
            });
        }

        private static ViewGroup tabBarIn(View view) {
            if (!(view instanceof ViewGroup) || view instanceof WebView) {
                return null;
            }
            ViewGroup group = (ViewGroup) view;
            for (int index = 0; index < group.getChildCount(); index++) {
                View child = group.getChildAt(index);
                if (child.isSelected() && child.hasOnClickListeners()) {
                    return group;
                }
                ViewGroup bar = tabBarIn(child);
                if (bar != null) {
                    return bar;
                }
            }
            return null;
        }

        private void watchTabsOf(ViewGroup bar) {
            for (int index = 0; index < bar.getChildCount(); index++) {
                watchTab(bar.getChildAt(index), index);
            }
            bar.setOnHierarchyChangeListener(new ViewGroup.OnHierarchyChangeListener() {
                @Override
                public void onChildViewAdded(View parent, View tab) {
                    watchTab(tab, bar.indexOfChild(tab));
                }

                @Override
                public void onChildViewRemoved(View parent, View tab) {}
            });
        }

        private void watchTab(View tab, int index) {
            tab.setAccessibilityDelegate(new View.AccessibilityDelegate() {
                @Override
                public void sendAccessibilityEvent(View host, int event) {
                    super.sendAccessibilityEvent(host, event);
                    if (event == AccessibilityEvent.TYPE_VIEW_CLICKED && host.isSelected()) {
                        notifyListeners("selectedTabTap", new JSObject().put("index", index));
                    }
                }
            });
        }
    }
}
`;
}
