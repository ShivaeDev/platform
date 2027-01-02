import { NATIVE_PAGE } from "#nativePage.ts";
import type { ProjectPart } from "#projects/Part.ts";
import { SHARED_FILES } from "#projects/sharedFiles.ts";
import { WATCHED_TABS } from "#projects/watchedTabs.ts";

// The area around the page, which an older WebView leaves free for the system's bars, belongs to Android's window. The page says its color
// through the NativePage plugin, and the launch screen stays until it did, so nobody sees the page inside the launch screen's color.
// Capacitor paints the window in the theme's color again whenever the phone's configuration changes, so the page's color follows it.
export function mainActivity(id: string, parts: readonly ProjectPart[]): string {
	const plugins = ["NativePage", ...parts.flatMap(({ android }) => android?.pagePlugins ?? [])];
	return `package ${id};

import android.content.ClipData;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.accessibility.AccessibilityEvent;
import android.webkit.WebView;
import androidx.core.content.FileProvider;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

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
    protected void load() {
        super.load();
        getBridge().getWebView().setWebChromeClient(new PhotoChooser(getBridge()));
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

        // The browser shows the page as a tab over the app, and the app opens again when the page leads to its link.
        @PluginMethod
        public void openSignIn(PluginCall call) {
            Bundle tab = new Bundle();
            tab.putBinder("android.support.customtabs.extra.SESSION", null);
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url"))).putExtras(tab));
            call.resolve();
        }

        @PluginMethod
        public void share(PluginCall call) {
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain");
            send.putExtra(Intent.EXTRA_TEXT, call.getString("text"));
            send.putExtra(Intent.EXTRA_TITLE, call.getString("title"));
            getActivity().startActivity(Intent.createChooser(send, null));
            call.resolve();
        }

${SHARED_FILES}        @PluginMethod
        public void watchTabs(PluginCall call) {
            getActivity().runOnUiThread(() -> {
                ViewGroup bar = tabBarIn(getActivity().getWindow().getDecorView());
                if (bar != null) {
                    watchTabsOf(bar);
                }
                call.resolve();
            });
        }

${WATCHED_TABS}    }
}
`;
}
