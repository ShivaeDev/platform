export function javaMessage(id: string): string {
	return `package ${id};

import org.json.JSONException;
import org.json.JSONObject;

final class PushMessage {
    final String answer;
    final String body;
    final String chip;
    final long countdown;
    final String id;
    final String json;
    final String kind;
    final String label;
    final String picture;
    final double progress;
    final String route;
    final long sentAt;
    final String set;
    final boolean silent;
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
        id = message.getString("i");
        kind = message.optString("k", null);
        label = message.optString("n", null);
        picture = message.optString("p", null);
        progress = message.optDouble("g", -1);
        route = message.optString("r", null);
        sentAt = message.optLong("s", System.currentTimeMillis());
        set = message.optString("c", null);
        silent = message.optBoolean("q", false);
        sound = message.optString("o", null);
        staysUntil = message.optLong("e", 0);
        title = message.getString("t");
        urgency = message.optString("u", null);
    }

    // The same place on the phone with the text of this message.
    PushMessage inPlaceOf(String shown, long endsAt) throws JSONException {
        return new PushMessage(new JSONObject(json).put("i", shown).put("e", endsAt).toString());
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
