import { ANSWER_PATH } from "@shivaedev/push/wire.ts";
import { quoted } from "#projects/push/quoted.ts";

// Android gives a receiver ten seconds, and the answer less, so that the app always ends it itself.
export function javaAnswer(id: string, host: string): string {
	return `package ${id};

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import androidx.core.app.RemoteInput;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.json.JSONException;
import org.json.JSONObject;

public class PushAnswer extends BroadcastReceiver {
    static final String TEXT = "text";
    private static final String BUTTON = "button";
    private static final String MESSAGE = "message";
    private static final int LIMIT_SECONDS = 8;
    private static final ExecutorService WORK = Executors.newCachedThreadPool();
    private static final Set<String> SENDING = ConcurrentHashMap.newKeySet();

    // Android takes two intents for one when only what they carry differs, so each names its message and its button in its address too.
    static PendingIntent by(Context context, PushMessage message, int button, boolean typed) {
        Intent intent = new Intent(context, PushAnswer.class)
            .addFlags(Intent.FLAG_RECEIVER_FOREGROUND)
            .setData(new Uri.Builder().scheme("push").authority("answer").appendPath(message.id).appendPath(String.valueOf(button)).build())
            .putExtra(BUTTON, button)
            .putExtra(MESSAGE, message.json);
        // Android writes what the person typed into the intent.
        int changes = typed ? (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0) : PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(context, 0, intent, changes | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        PushMessage message;
        try {
            message = new PushMessage(String.valueOf(intent.getStringExtra(MESSAGE)));
        } catch (JSONException unreadable) {
            return;
        }
        if (message.answer == null || !SENDING.add(message.id)) {
            return;
        }
        PendingResult result = goAsync();
        Bundle typed = RemoteInput.getResultsFromIntent(intent);
        String text = typed == null ? null : String.valueOf(typed.getCharSequence(TEXT));
        Future<Reply> asked = WORK.submit(() -> post(message.answer, intent.getIntExtra(BUTTON, 0), text));
        WORK.execute(() -> {
            try {
                asked.get(LIMIT_SECONDS, TimeUnit.SECONDS).show(context, message);
            } catch (Exception failed) {
                asked.cancel(true);
                PushNotices.showAgain(context, message);
                Log.w("PushAnswer", "The host took no answer, so the notification stays");
            } finally {
                SENDING.remove(message.id);
                result.finish();
            }
        });
    }

    private static Reply post(String answer, int button, String text) throws IOException, JSONException {
        HttpURLConnection connection = (HttpURLConnection) new URL(${quoted(`${host}${ANSWER_PATH}`)}).openConnection();
        try {
            connection.setConnectTimeout(LIMIT_SECONDS * 1000);
            connection.setReadTimeout(LIMIT_SECONDS * 1000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setDoOutput(true);
            try (OutputStream body = connection.getOutputStream()) {
                body.write(new JSONObject().put("answer", answer).put("button", button).putOpt("text", text).toString().getBytes(StandardCharsets.UTF_8));
            }
            int status = connection.getResponseCode();
            return new Reply(status, status == HttpURLConnection.HTTP_OK ? new JSONObject(read(connection)) : null);
        } finally {
            connection.disconnect();
        }
    }

    private static String read(HttpURLConnection connection) throws IOException {
        try (InputStream body = connection.getInputStream()) {
            ByteArrayOutputStream text = new ByteArrayOutputStream();
            byte[] part = new byte[4096];
            for (int length = body.read(part); length != -1; length = body.read(part)) {
                text.write(part, 0, length);
            }
            return new String(text.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static final class Reply {
        private final int status;
        private final JSONObject text;

        Reply(int status, JSONObject text) {
            this.status = status;
            this.text = text;
        }

        void show(Context context, PushMessage message) throws JSONException {
            if (status == HttpURLConnection.HTTP_OK) {
                PushNotices.replace(context, message, text.getString("title"), text.getString("body"));
            } else if (status == HttpURLConnection.HTTP_NO_CONTENT || status == HttpURLConnection.HTTP_GONE) {
                PushNotices.remove(context, message.id);
            } else {
                PushNotices.showAgain(context, message);
            }
        }
    }
}
`;
}
