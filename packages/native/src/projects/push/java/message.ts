export function javaMessage(id: string): string {
	return `package ${id};

import org.json.JSONException;
import org.json.JSONObject;

final class PushMessage {
    final String answer;
    final String body;
    final String chip;
    final long endsAt;
    final String id;
    final String json;
    final String kind;
    final String label;
    final String route;
    final String set;
    final String title;

    PushMessage(String json) throws JSONException {
        JSONObject message = new JSONObject(json);
        this.json = json;
        answer = message.optString("a", null);
        body = message.getString("b");
        chip = message.optString("h", null);
        endsAt = message.optLong("e", 0);
        id = message.getString("i");
        kind = message.optString("k", null);
        label = message.optString("n", null);
        route = message.optString("r", null);
        set = message.optString("c", null);
        title = message.getString("t");
    }
}
`;
}
