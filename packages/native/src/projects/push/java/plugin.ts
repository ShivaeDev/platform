import { NATIVE_PUSH } from "#nativePush.ts";

// Android leaves a notification standing when one of its buttons opened the app, so the app takes it away as an iPhone does.
export function javaPlugin(id: string): string {
	return `package ${id};

import android.content.Intent;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "${NATIVE_PUSH}")
public class ${NATIVE_PUSH} extends Plugin {
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        String tag = intent.getStringExtra(PushRoute.TAG);
        if (tag != null) {
            PushNotices.remove(getContext(), tag);
        }
    }

    @PluginMethod
    public void make(PluginCall call) {
        String key = PushKey.make(getContext());
        if (key == null) {
            call.reject("The phone's storage took no key");
            return;
        }
        call.resolve(kept(key));
    }

    @PluginMethod
    public void read(PluginCall call) {
        call.resolve(kept(PushKey.read(getContext())));
    }

    // Android's settings list a kind only once its channel exists, which is otherwise at its first message.
    @PluginMethod
    public void list(PluginCall call) {
        try {
            JSArray kinds = call.getArray("kinds");
            for (int index = 0; index < kinds.length(); index += 1) {
                JSONObject kind = kinds.getJSONObject(index);
                PushChannels.make(getContext(), kind.getString("kind"), kind.getString("label"), kind.getBoolean("quiet"), kind.optString("sound"));
            }
            call.resolve();
        } catch (JSONException unreadable) {
            call.reject("The page named the kinds of news in a way that the phone cannot read");
        }
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        getActivity().startActivity(
            new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
        );
        call.resolve();
    }

    private JSObject kept(String key) {
        JSObject kept = new JSObject().put("allowed", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        return key == null ? kept : kept.put("key", key);
    }
}
`;
}
