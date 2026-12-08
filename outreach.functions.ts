import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { demoPosts } from "./demo-posts";
import { gmailConfigured, gmailProfile, linkedinProfile, sendGmail } from "./gmail.server";
import { isDemoEmail, isUSLocation, isValidEmail, isWithin24h, matchesKeywords } from "./outreach";

export const getIntegrations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const [li, gm] = await Promise.all([linkedinProfile(), gmailProfile()]);
    return { linkedin: li, gmail: gm, gmailConfigured: gmailConfigured() };
  });

export const runSearch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ keywords: z.array(z.string().min(1)).min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const now = new Date();
    // LinkedIn offers no public post-search API, so search runs on labelled demo data.
    const all = demoPosts(now);
    const relevant = all.filter((p) => matchesKeywords(p, data.keywords));
    const recent = relevant.filter((p) => isWithin24h(p.posted_at, now));
    const us = recent.filter((p) => isUSLocation(p.location, p.country));

    const { data: saved, error } = await supabase
      .from("job_posts")
      .upsert(all.map((p) => ({ ...p, user_id: userId, source: "demo" })), { onConflict: "user_id,external_id" })
      .select("id, external_id");
    if (error) throw new Error(error.message);
    const idOf = new Map((saved ?? []).map((r) => [r.external_id, r.id]));

    const recruiters = us
      .filter((p) => isValidEmail(p.recruiter_email) && p.recruiter_name)
      .map((p) => ({
        user_id: userId,
        job_post_id: idOf.get(p.external_id) ?? null,
        name: p.recruiter_name ?? "",
        email: (p.recruiter_email ?? "").toLowerCase(),
        company: p.company,
        job_title: p.title,
        location: p.location,
        post_url: p.post_url,
      }));
    let extracted = 0;
    if (recruiters.length) {
      const { data: ins, error: e2 } = await supabase
        .from("recruiters")
        .upsert(recruiters, { onConflict: "user_id,email", ignoreDuplicates: true })
        .select("id");
      if (e2) throw new Error(e2.message);
      extracted = ins?.length ?? 0;
    }

    const stats = { found: all.length, relevant: relevant.length, last24h: recent.length, us: us.length, extracted };
    await supabase.from("activities").insert([
      { user_id: userId, kind: "search", message: `Searched ${data.keywords.length} keywords (demo): ${all.length} posts, ${us.length} US jobs in last 24h`, meta: stats },
      { user_id: userId, kind: "extraction", message: `Extracted ${extracted} new recruiter${extracted === 1 ? "" : "s"}`, meta: stats },
    ]);
    return stats;
  });

export const sendEmails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      items: z.array(z.object({ recruiterId: z.string().uuid(), subject: z.string().min(1).max(300), body: z.string().min(1).max(20000) })).min(1).max(50),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const results: Array<{ recruiterId: string; status: "sent" | "failed" | "skipped"; reason?: string }> = [];
    for (const item of data.items) {
      const { data: rec } = await supabase.from("recruiters").select("id, email").eq("id", item.recruiterId).maybeSingle();
      if (!rec) { results.push({ recruiterId: item.recruiterId, status: "failed", reason: "Recruiter not found" }); continue; }
      const { data: dup } = await supabase.from("emails").select("id").eq("status", "sent").ilike("to_email", rec.email).limit(1);
      if (dup && dup.length) { results.push({ recruiterId: rec.id, status: "skipped", reason: "Already emailed" }); continue; }

      const { data: row, error } = await supabase
        .from("emails")
        .insert({ user_id: userId, recruiter_id: rec.id, to_email: rec.email, subject: item.subject, body: item.body, status: "pending" })
        .select("id").single();
      if (error || !row) { results.push({ recruiterId: rec.id, status: "failed", reason: "Could not queue email" }); continue; }

      let status: "sent" | "failed" = "failed";
      let reason: string | undefined;
      let msgId: string | null = null;
      if (!isValidEmail(rec.email)) reason = "Invalid email address";
      else if (isDemoEmail(rec.email)) reason = "Demo address — not deliverable, not sent";
      else if (!gmailConfigured()) reason = "Gmail is not connected";
      else {
        try { msgId = await sendGmail(rec.email, item.subject, item.body); status = "sent"; }
        catch (e) { reason = e instanceof Error ? e.message : "Send failed"; }
      }
      await supabase.from("emails").update({ status, error: reason ?? null, gmail_message_id: msgId, sent_at: status === "sent" ? new Date().toISOString() : null }).eq("id", row.id);
      await supabase.from("recruiters").update({ email_status: status }).eq("id", rec.id);
      results.push(reason ? { recruiterId: rec.id, status, reason } : { recruiterId: rec.id, status });
    }
    const sent = results.filter((r) => r.status === "sent").length;
    const failed = results.filter((r) => r.status === "failed").length;
    const skipped = results.filter((r) => r.status === "skipped").length;
    await supabase.from("activities").insert({ user_id: userId, kind: "email", message: `Email run: ${sent} sent, ${failed} failed, ${skipped} skipped as duplicates`, meta: { sent, failed, skipped } });
    return { results, sent, failed, skipped };
  });
