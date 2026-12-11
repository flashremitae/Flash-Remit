import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const mailFrom = Deno.env.get("MAIL_FROM");

  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Server configuration is incomplete" }, 500);
  if (!resendKey || !mailFrom) return json({ error: "Email provider is not configured yet" }, 503);

  const authorization = request.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) return json({ error: "Authentication required" }, 401);

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await callerClient.auth.getUser(token);
  if (userError || !userData.user) return json({ error: "Invalid session" }, 401);

  const { data: roleRows, error: roleError } = await callerClient
    .from("user_roles")
    .select("role")
    .eq("user_id", userData.user.id)
    .in("role", ["super_admin", "admin", "operations"]);
  if (roleError || !roleRows?.length) return json({ error: "Not authorized" }, 403);

  let payload: { ticket_id?: string };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }
  if (!payload.ticket_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.ticket_id)) {
    return json({ error: "A valid ticket_id is required" }, 400);
  }

  const serviceClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: ticket, error: ticketError } = await serviceClient
    .from("support_tickets")
    .select("id,user_id,subject,staff_reply,staff_replied_at")
    .eq("id", payload.ticket_id)
    .maybeSingle();
  if (ticketError || !ticket) return json({ error: "Support ticket not found" }, 404);
  if (!ticket.staff_reply?.trim()) return json({ error: "No staff reply is available to notify" }, 409);

  const { data: customerData, error: customerError } = await serviceClient.auth.admin.getUserById(ticket.user_id);
  const customerEmail = customerData?.user?.email;
  if (customerError || !customerEmail) return json({ error: "Customer email address is unavailable" }, 404);

  const subject = "A reply to your Flash Remit support request";
  const safeSubject = escapeHtml(ticket.subject || "Support request");
  const safeReply = escapeHtml(ticket.staff_reply).replace(/\n/g, "<br>");
  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: mailFrom,
      to: [customerEmail],
      subject,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222"><h2>Flash Remit support update</h2><p>Our team has replied to your support request:</p><p><strong>${safeSubject}</strong></p><div style="padding:16px;background:#f3f4f6;border-radius:8px;line-height:1.6">${safeReply}</div><p>Sign in to Flash Remit to view your support history and continue the conversation.</p></div>`,
      text: `Flash Remit support update\n\nOur team has replied to: ${ticket.subject}\n\n${ticket.staff_reply}\n\nSign in to Flash Remit to view your support history.`,
    }),
  });
  const responseData = await sent.json().catch(() => ({}));
  if (!sent.ok) return json({ error: "Email provider rejected the message", details: responseData }, 502);
  return json({ success: true, email_id: responseData.id ?? null });
});
