// Takes the place of the plugin's own service, which shows nothing of a message that holds data alone. Each new token still goes to the plugin.
export function javaService(id: string): string {
	return `package ${id};

import android.graphics.Bitmap;
import android.util.Log;
import com.capacitorjs.plugins.pushnotifications.PushNotificationsPlugin;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.security.GeneralSecurityException;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

public class PushService extends FirebaseMessagingService {
    @Override
    public void onNewToken(String token) {
        PushNotificationsPlugin.onNewToken(token);
    }

    @Override
    public void onMessageReceived(RemoteMessage received) {
        Map<String, String> data = received.getData();
        String key = PushKey.read(this);
        try {
            if (key != null && data.containsKey("w")) {
                JSONObject withdrawal = new JSONObject(PushSeal.open(key, data.get("w")));
                PushNotices.withdraw(this, withdrawal.getString("k"), withdrawal.optString("x", null), withdrawal.getLong("s"));
                return;
            }
            if (key != null && data.containsKey("u")) {
                PushNotices.change(this, new PushMessage(PushSeal.open(key, data.get("u"))));
                return;
            }
            if (key != null && data.containsKey("s")) {
                PushMessage message = new PushMessage(PushSeal.open(key, data.get("s")));
                PushNotices.show(this, message);
                Bitmap picture = message.picture == null ? null : PushPicture.load(message.picture);
                if (picture != null) {
                    PushNotices.addPicture(this, message, picture);
                }
                return;
            }
        } catch (GeneralSecurityException | JSONException unreadable) {
            Log.w("PushService", "A notification could not be opened, so its placeholder is shown");
        }
        if (data.containsKey("pt")) {
            PushNotices.showPlaceholder(this, String.valueOf(received.getMessageId()), data.get("pt"), data.get("pb"));
        }
    }
}
`;
}
