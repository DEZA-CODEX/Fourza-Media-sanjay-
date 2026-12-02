import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPER_ADMIN_EMAIL = "sanjayraga1610vino@gmail.com";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function validEmail(email: string): boolean {
  return /^[^\s@<>(),;:\\"\[\]]+@[^\s@<>(),;:\\"\[\]]+\.[^\s@<>(),;:\\"\[\]]{2,}$/.test(email) && email.length <= 254;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Supabase service credentials are not configured." }, 500);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return json({ error: "Missing authorization token." }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Cryptographically verify caller JWT and require Super Admin identity + public.fourza_admin_users row
  const { data: userData, error: userError } = await adminClient.auth.getUser(token);
  const caller = userData?.user;
  const callerEmail = (caller?.email ?? "").trim().toLowerCase();

  if (userError || !caller || callerEmail !== SUPER_ADMIN_EMAIL) {
    return json({ error: "Super Admin access required." }, 403);
  }

  const { data: callerRow, error: roleErr } = await adminClient
    .from("fourza_admin_users")
    .select("user_id")
    .eq("user_id", caller.id)
    .maybeSingle();

  if (roleErr || !callerRow?.user_id) {
    return json({ error: "Super Admin authorization not found in database." }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON request body." }, 400);
  }

  const action = String(body?.action ?? "").trim();

  try {
    if (action === "list") {
      const { data: rows, error: listErr } = await adminClient
        .from("fourza_content_editors")
        .select("user_id, email, full_name, active, created_at")
        .order("created_at", { ascending: false });

      if (listErr) {
        return json({ error: listErr.message }, 500);
      }

      const { data: authUsersData } = await adminClient.auth.admin.listUsers({ perPage: 200 });
      const lastSignInById = new Map<string, string | null>();
      for (const u of authUsersData?.users ?? []) {
        lastSignInById.set(u.id, u.last_sign_in_at ?? null);
      }

      const editors = (rows ?? []).map((row) => ({
        user_id: row.user_id,
        email: row.email,
        full_name: row.full_name ?? "",
        active: row.active !== false,
        created_at: row.created_at,
        last_sign_in_at: lastSignInById.get(row.user_id) ?? null,
      }));

      return json({ editors });
    }

    if (action === "create") {
      const email = String(body?.email ?? "").trim().toLowerCase();
      const password = String(body?.password ?? "");
      const fullName = String(body?.fullName ?? "").trim().slice(0, 80);

      if (!validEmail(email)) {
        return json({ error: "Enter a valid editor email address." }, 400);
      }
      if (email === SUPER_ADMIN_EMAIL) {
        return json({ error: "That email belongs to the Super Admin account." }, 400);
      }
      if (password.length < 8 || password.length > 128) {
        return json({ error: "Password must be at least 8 characters." }, 400);
      }

      let targetUserId: string | null = null;
      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: fullName ? { full_name: fullName } : undefined,
      });

      if (createErr) {
        const msg = createErr.message.toLowerCase();
        if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
          const { data: existingList, error: lookupErr } = await adminClient.auth.admin.listUsers({ perPage: 200 });
          if (lookupErr) return json({ error: lookupErr.message }, 500);
          const match = (existingList?.users ?? []).find(
            (u) => (u.email ?? "").trim().toLowerCase() === email,
          );
          if (!match) return json({ error: createErr.message }, 400);
          const { error: updErr } = await adminClient.auth.admin.updateUserById(match.id, {
            password,
            email_confirm: true,
            ban_duration: "none",
            user_metadata: fullName ? { full_name: fullName } : undefined,
          });
          if (updErr) return json({ error: updErr.message }, 500);
          targetUserId = match.id;
        } else {
          return json({ error: createErr.message }, 400);
        }
      } else {
        targetUserId = created.user?.id ?? null;
      }

      if (!targetUserId) {
        return json({ error: "Could not create editor user account." }, 500);
      }

      const { data: inserted, error: insertErr } = await adminClient
        .from("fourza_content_editors")
        .upsert(
          {
            user_id: targetUserId,
            email,
            active: true,
            full_name: fullName,
            created_by: caller.id,
          },
          { onConflict: "user_id" },
        )
        .select("user_id, email, full_name, active, created_at")
        .single();

      if (insertErr) {
        return json({ error: insertErr.message }, 500);
      }

      return json({
        editor: {
          ...inserted,
          last_sign_in_at: null,
        },
      });
    }

    if (action === "reset_password") {
      const userId = String(body?.userId ?? "").trim();
      const password = String(body?.password ?? "");
      if (!userId || userId === caller.id) {
        return json({ error: "Invalid editor user ID." }, 400);
      }
      if (password.length < 8 || password.length > 128) {
        return json({ error: "New password must be at least 8 characters." }, 400);
      }

      const { data: targetRow } = await adminClient
        .from("fourza_content_editors")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (!targetRow) {
        return json({ error: "Editor account not found." }, 404);
      }

      const { error: updErr } = await adminClient.auth.admin.updateUserById(userId, { password });
      if (updErr) return json({ error: updErr.message }, 500);

      return json({ success: true });
    }

    if (action === "toggle_active") {
      const userId = String(body?.userId ?? "").trim();
      const active = body?.active === true;
      if (!userId || userId === caller.id) {
        return json({ error: "Invalid editor user ID." }, 400);
      }

      const { data: targetRow } = await adminClient
        .from("fourza_content_editors")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (!targetRow) {
        return json({ error: "Editor account not found." }, 404);
      }

      const { error: dbErr } = await adminClient
        .from("fourza_content_editors")
        .update({ active })
        .eq("user_id", userId);
      if (dbErr) return json({ error: dbErr.message }, 500);

      const { error: banErr } = await adminClient.auth.admin.updateUserById(userId, {
        ban_duration: active ? "none" : "876000h",
      });
      if (banErr) return json({ error: banErr.message }, 500);

      return json({ success: true, active });
    }

    if (action === "delete") {
      const userId = String(body?.userId ?? "").trim();
      if (!userId || userId === caller.id) {
        return json({ error: "Invalid editor user ID." }, 400);
      }

      const { data: targetRow } = await adminClient
        .from("fourza_content_editors")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (!targetRow) {
        return json({ error: "Editor account not found." }, 404);
      }

      const { error: delDbErr } = await adminClient
        .from("fourza_content_editors")
        .delete()
        .eq("user_id", userId);
      if (delDbErr) return json({ error: delDbErr.message }, 500);

      const { error: delAuthErr } = await adminClient.auth.admin.deleteUser(userId);
      if (delAuthErr) return json({ error: delAuthErr.message }, 500);

      return json({ success: true });
    }

    return json({ error: "Unsupported action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected error." }, 500);
  }
});
