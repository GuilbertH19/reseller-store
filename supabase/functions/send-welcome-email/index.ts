import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function json(body: Record<string, unknown>, status = 200, origin = "*") {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin, "Content-Type": "application/json" }
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char] as string);
}

function welcomeEmailHtml(name: string, code: string, shopUrl: string, postalAddress: string) {
  const safeName = escapeHtml(name || "there");
  const safeCode = escapeHtml(code);
  const safeUrl = escapeHtml(shopUrl);
  const safeAddress = escapeHtml(postalAddress);
  return [
'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>Welcome to 809</title></head>',
'<body style="margin:0;padding:0;background:#f4f4f1;font-family:Arial,Helvetica,sans-serif;color:#111111">',
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f4f1;padding:34px 12px"><tr><td align="center">',
'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background:#ffffff">',
'<tr><td style="padding:30px 34px 25px;border-bottom:1px solid #e8e8e5"><div style="font-size:32px;font-weight:800;letter-spacing:-2px">809</div><div style="margin-top:7px;font-size:9px;letter-spacing:3px;color:#777;text-transform:uppercase">A considered edit of streetwear, luxury &amp; footwear</div></td></tr>',
'<tr><td style="padding:38px 34px 10px"><div style="font-size:10px;letter-spacing:2.5px;color:#888;text-transform:uppercase">Welcome to 809</div><h1 style="font-size:30px;line-height:1.12;letter-spacing:-1px;margin:13px 0 12px;font-weight:700">You&#39;re on the list, '+safeName+'.</h1><p style="font-size:14px;line-height:1.75;color:#555;margin:0">Thanks for creating an account with 809. As a welcome gift, here is a personal discount ticket for your first visit to the store.</p></td></tr>',
'<tr><td style="padding:28px 34px 30px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#d9b86b;border:1px dashed #92712f">',
'<tr><td align="center" style="padding:27px 20px 23px;border-bottom:1px dashed rgba(70,48,8,.55)"><div style="font-size:10px;letter-spacing:3px;font-weight:700;text-transform:uppercase;color:#4d3a16">A little something from 809</div><div style="font-size:66px;line-height:1;font-weight:800;letter-spacing:-5px;color:#17130b;margin:14px 0 7px">10% OFF</div><div style="font-size:11px;letter-spacing:2px;font-weight:700;color:#4d3a16;text-transform:uppercase">ANY PURCHASE</div></td></tr>',
'<tr><td align="center" style="padding:18px 15px 22px"><div style="font-size:9px;letter-spacing:2px;color:#4d3a16;text-transform:uppercase;margin-bottom:8px">Your personal welcome code</div><div style="display:inline-block;background:#fff9e9;border:1px dashed #8f6d2b;padding:12px 22px;font-size:18px;font-weight:800;letter-spacing:2px;color:#17130b">'+safeCode+'</div><div style="font-size:10px;line-height:1.6;color:#4d3a16;margin-top:12px">One use per customer · Keep this code for checkout when 809 opens.</div></td></tr>',
'</table></td></tr><tr><td align="center" style="padding:0 34px 36px"><a href="'+safeUrl+'" style="display:inline-block;background:#111;color:#fff;text-decoration:none;font-size:10px;letter-spacing:2px;text-transform:uppercase;font-weight:700;padding:16px 28px">Explore 809&nbsp;&nbsp; ↗</a></td></tr>',
'<tr><td style="background:#111;padding:23px 30px;text-align:center"><div style="font-size:17px;font-weight:800;letter-spacing:-1px;color:#fff">809</div><div style="font-size:9px;line-height:1.8;color:#bdbdbd;margin-top:8px">You received this one-time welcome email because an account was created with this address at 809.<br>'+safeAddress+'</div><div style="font-size:8px;line-height:1.6;color:#777;margin-top:12px">This welcome message is separate from optional newsletter updates.</div></td></tr>',
'</table></td></tr></table></body></html>'
  ].join("");
}

Deno.serve(async (req: Request) => {
  const storefrontUrl = Deno.env.get("STOREFRONT_URL") || "https://guilberth19.github.io/reseller-store/";
  let allowedOrigin = "*";
  try { allowedOrigin = new URL(storefrontUrl).origin; }
  catch { return json({ error: "STOREFRONT_URL is not a valid URL." }, 500, "*"); }

  if (req.method === "OPTIONS") return new Response("ok", { headers: { ...corsHeaders, "Access-Control-Allow-Origin": allowedOrigin } });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, allowedOrigin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => {
    try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; }
    catch { return ""; }
  })();
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const emailFrom = Deno.env.get("EMAIL_FROM");
  const postalAddress = Deno.env.get("BUSINESS_POSTAL_ADDRESS");

  if (!supabaseUrl || !serviceRoleKey) return json({ error: "Supabase server credentials are unavailable." }, 500, allowedOrigin);
  if (!resendKey || !emailFrom || !postalAddress) return json({ error: "Email setup is incomplete. Configure RESEND_API_KEY, EMAIL_FROM and BUSINESS_POSTAL_ADDRESS." }, 503, allowedOrigin);

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json({ error: "Sign in before requesting the welcome email." }, 401, allowedOrigin);

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user?.id || !user.email) return json({ error: "The signed-in account could not be verified." }, 401, allowedOrigin);
  if (!user.email_confirmed_at) return json({ status: "confirmation_required" }, 200, allowedOrigin);

  const { data: existing, error: lookupError } = await admin.from("welcome_coupons")
    .select("id,user_id,coupon_code,discount_percent,email_sent_at")
    .eq("user_id", user.id).maybeSingle();
  if (lookupError) return json({ error: "Could not look up your welcome coupon." }, 500, allowedOrigin);
  if (existing?.email_sent_at) return json({ status: "already_sent", coupon_code: existing.coupon_code, discount_percent: existing.discount_percent }, 200, allowedOrigin);

  let coupon = existing;
  if (!coupon) {
    const code = "809-" + crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
    const { data: created, error: insertError } = await admin.from("welcome_coupons")
      .insert({ user_id: user.id, coupon_code: code, discount_percent: 10 })
      .select("id,user_id,coupon_code,discount_percent,email_sent_at").single();
    if (insertError) {
      const { data: retry } = await admin.from("welcome_coupons").select("id,user_id,coupon_code,discount_percent,email_sent_at").eq("user_id", user.id).maybeSingle();
      if (!retry) return json({ error: "Could not issue your welcome coupon." }, 500, allowedOrigin);
      coupon = retry;
    } else coupon = created;
  }
  if (coupon.email_sent_at) return json({ status: "already_sent", coupon_code: coupon.coupon_code, discount_percent: coupon.discount_percent }, 200, allowedOrigin);

  const fullName = String(user.user_metadata?.full_name || "").trim();
  const firstName = fullName ? fullName.split(/\s+/)[0] : "there";
  const shopUrl = storefrontUrl.replace(/\/+$/, "") + "/";
  const html = welcomeEmailHtml(firstName, coupon.coupon_code, shopUrl, postalAddress);

  const resendResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": "Bearer " + resendKey, "Content-Type": "application/json", "Idempotency-Key": "809-welcome-" + user.id },
    body: JSON.stringify({
      from: emailFrom,
      to: [user.email],
      subject: "Welcome to 809 — your 10% OFF ticket",
      html,
      text: ["WELCOME TO 809", "Thanks for creating an account, " + firstName + ".", "Your personal welcome code: " + coupon.coupon_code, "10% OFF ANY PURCHASE at 809. One use per customer.", "Keep this code for checkout when 809 opens: " + shopUrl, postalAddress].join("\n\n")
    })
  });
  const resendBody = await resendResponse.json().catch(() => ({}));
  if (!resendResponse.ok) {
    console.error("Resend rejected welcome email", resendResponse.status, resendBody);
    return json({ error: "Your account is ready, but the welcome email could not be sent. Please try again later." }, 502, allowedOrigin);
  }
  const { error: markError } = await admin.from("welcome_coupons")
    .update({ email_sent_at: new Date().toISOString(), resend_email_id: resendBody.id || null })
    .eq("id", coupon.id);
  if (markError) console.error("Could not mark welcome email as sent", markError);
  return json({ status: "email_sent", coupon_code: coupon.coupon_code, discount_percent: 10 }, 200, allowedOrigin);
});
