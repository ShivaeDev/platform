import { NATIVE_PAGE } from "#nativePage.ts";

// The area around the page, which an older WebView leaves free for the system's bars, belongs to Android's window. The page says its color
// through the NativePage plugin, and the launch screen stays until it did, so nobody sees the page inside the launch screen's color.
// Capacitor paints the window in the theme's color again whenever the phone's configuration changes, so the page's color follows it.
export function mainActivity(id: string): string {
	return `package ${id};

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.Window;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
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
        registerPlugin(NativePage.class);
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
    }
}
`;
}
