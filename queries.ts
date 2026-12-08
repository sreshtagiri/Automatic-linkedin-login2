import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_TEMPLATE } from "./outreach";

const must = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};

export const postsQuery = queryOptions({
  queryKey: ["job_posts"],
  queryFn: async () => must(await supabase.from("job_posts").select("*").order("posted_at", { ascending: false }).limit(500)),
});
export const recruitersQuery = queryOptions({
  queryKey: ["recruiters"],
  queryFn: async () => must(await supabase.from("recruiters").select("*").order("created_at", { ascending: false }).limit(1000)),
});
export const emailsQuery = queryOptions({
  queryKey: ["emails"],
  queryFn: async () => must(await supabase.from("emails").select("*").order("created_at", { ascending: false }).limit(1000)),
});
export const activitiesQuery = queryOptions({
  queryKey: ["activities"],
  queryFn: async () => must(await supabase.from("activities").select("*").order("created_at", { ascending: false }).limit(300)),
});
export const templateQuery = queryOptions({
  queryKey: ["template"],
  queryFn: async () => {
    const d = must(await supabase.from("email_templates").select("subject, body").maybeSingle());
    return d ?? DEFAULT_TEMPLATE;
  },
});
