import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return json(500, { error: "Server configuration is incomplete." });
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!token) return json(401, { error: "Sign in required." });
    const caller = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
    const { data: authData, error: authError } = await caller.auth.getUser(token);
    if (authError || !authData.user) return json(401, { error: "Invalid session." });
    const { data: roleRows, error: roleError } = await caller.from("user_roles").select("role").eq("user_id", authData.user.id);
    if (roleError || !roleRows?.some((r: { role: string }) => ["super_admin", "admin", "compliance", "operations", "finance"].includes(r.role))) {
      return json(403, { error: "Administrator access required." });
    }
    const payload = await req.json();
    const userId = String(payload.user_id || "");
    const title = String(payload.title || "").trim().slice(0, 100);
    const body = String(payload.body || "").trim().slice(0, 220);
    const eventType = String(payload.event_type || "").trim().slice(0, 80);
    const route = typeof payload.route === "string" && payload.route.startsWith("/") ? payload.route.slice(0, 200) : null;
    const recordId = typeof payload.related_record_id === "string" ? payload.related_record_id : null;
    if (!/^[0-9a-f-]{36}$/i.test(userId) || !title || !body || !eventType) return json(400, { error: "A valid user, title, body and event type are required." });
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: saveError } = await admin.from("customer_notifications").insert({
      user_id: userId, title, body, event_type: eventType, related_record_id: recordId, route,
    });
    if (saveError) return json(500, { error: "Could not save the customer notification." });
    const { data: devices, error: deviceError } = await admin.from("customer_push_tokens").select("expo_push_token").eq("user_id", userId);
    if (deviceError) return json(500, { error: "Could not load customer devices." });
    const messages = (devices || []).map((device: { expo_push_token: string }) => ({
      to: device.expo_push_token, sound: "default", title, body,
      data: { route, event_type: eventType, related_record_id: recordId },
      channelId: "flash-remit-updates",
    }));
    if (!messages.length) return json(200, { saved: true, sent: 0, reason: "No registered customer devices." });
    const expoResponse = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Accept": "application/json", "Accept-encoding": "gzip, deflate", "Content-Type": "application/json" },
      body: JSON.stringify(messages),
    });
    const expoResult = await expoResponse.json().catch(() => ({}));
    if (!expoResponse.ok) return json(502, { saved: true, error: "Expo push service rejected the notification.", details: expoResult });
    return json(200, { saved: true, sent: messages.length, result: expoResult });
  } catch (error) {
    return json(500, { error: error instanceof Error ? error.message : "Unexpected error." });
  }
});
