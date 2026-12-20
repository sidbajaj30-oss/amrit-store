// /api/reset-team-password.js
// Runs on Vercel's server only. Lets a signed-in OWNER set a new password
// for a team member. Uses the secret service-role key (never in the browser).
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: "Server is missing Supabase configuration." });
  }

  const { memberId, newPassword, requesterToken } = req.body || {};
  if (!memberId || !newPassword || !requesterToken) {
    return res.status(400).json({ error: "Missing required fields." });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);

  try {
    // The requester must be a signed-in Owner.
    const { data: userData, error: userErr } = await admin.auth.getUser(requesterToken);
    if (userErr || !userData?.user) return res.status(401).json({ error: "Not signed in." });
    const { data: requesterProfile, error: profErr } = await admin
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();
    if (profErr || requesterProfile?.role !== "owner") {
      return res.status(403).json({ error: "Only an Owner can reset passwords." });
    }

    // The target must be an existing team member.
    const { data: target, error: targetErr } = await admin
      .from("profiles")
      .select("id")
      .eq("id", memberId)
      .single();
    if (targetErr || !target) return res.status(404).json({ error: "Team member not found." });

    const { error: updErr } = await admin.auth.admin.updateUserById(memberId, { password: String(newPassword) });
    if (updErr) throw updErr;

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Something went wrong." });
  }
}
