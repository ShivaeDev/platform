import { NATIVE_PUSH } from "#nativePush.ts";

// Android leaves a notification standing when one of its buttons opened the app, so the app takes it away as an iPhone does.
export function javaPlugin(id: string): string {
	return `package ${id};

import android.content.Intent;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "${NATIVE_PUSH}")
public class ${NATIVE_PUSH} extends Plugin {
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        String tag = intent.getStringExtra(PushNotices.TAG);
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

    private JSObject kept(String key) {
        JSObject kept = new JSObject().put("allowed", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        return key == null ? kept : kept.put("key", key);
    }
}
`;
}
