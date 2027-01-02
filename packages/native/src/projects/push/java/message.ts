export function javaMessage(id: string): string {
	return `package ${id};

import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class PushMessage {
    final String answer;
    final String body;
    final List<Button> buttons = new ArrayList<>();
    final String chip;
    final long countdown;
    final String from;
    final String id;
    final String json;
    final String key;
    final String kind;
    final String label;
    final String look;
    final String lookPicture;
    final String picture;
    final double progress;
    final String route;
    final long sentAt;
    final String sound;
    final long staysUntil;
    final String title;
    final String urgency;

    PushMessage(String json) throws JSONException {
        JSONObject message = new JSONObject(json);
        this.json = json;
        answer = message.optString("a", null);
        body = message.getString("b");
        chip = message.optString("h", null);
        countdown = message.optLong("d", 0);
        from = message.optString("f", null);
        id = message.getString("i");
        key = message.optString("x", null);
        kind = message.optString("k", null);
        label = message.optString("n", null);
        JSONObject named = message.optJSONObject("l");
        look = named == null ? null : named.getString("n");
        lookPicture = named == null ? null : named.getString("p");
        picture = message.optString("p", null);
        progress = message.optDouble("g", -1);
        route = message.optString("r", null);
        sentAt = message.optLong("s", System.currentTimeMillis());
        sound = message.optString("o", null);
        staysUntil = message.optLong("e", 0);
        title = message.getString("t");
        urgency = message.optString("u", null);
        JSONArray drawn = message.optJSONArray("c");
        for (int index = 0; drawn != null && index < drawn.length(); index += 1) {
            buttons.add(new Button(drawn.getJSONObject(index)));
        }
    }

    // The same place on the phone with the text of this message.
    PushMessage inPlaceOf(String shown, long endsAt) throws JSONException {
        return new PushMessage(new JSONObject(json).put("i", shown).put("e", endsAt).toString());
    }

    static final class Button {
        final String opens;
        final String reply;
        final String title;

        Button(JSONObject button) throws JSONException {
            opens = button.optString("o", null);
            reply = button.optString("r", null);
            title = button.getString("t");
        }
    }

    boolean isQuiet() {
        return "quiet".equals(urgency);
    }

    boolean isUrgent() {
        return "urgent".equals(urgency);
    }
}
`;
}
