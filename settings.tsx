import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Linkedin, Mail } from "lucide-react";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { getIntegrations } from "@/lib/outreach.functions";
import { templateQuery } from "@/lib/queries";
import { DEFAULT_TEMPLATE } from "@/lib/outreach";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Connections & Template", "LinkedIn and Gmail connections and the outreach email template."),
  component: () => <AppShell title="Connections & Template"><Body /></AppShell>,
});

function Conn({ icon: Icon, name, value, note }: { icon: typeof Mail; name: string; value: string | null | undefined; note: string }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3">
      <div className="grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-5" /></div>
      <div className="min-w-0"><p className="font-medium">{name}</p><p className="truncate text-xs text-muted-foreground">{value ?? note}</p></div>
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${value ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>{value ? "Connected" : "Not connected"}</span>
    </div>
  );
}

function Body() {
  const qc = useQueryClient();
  const integ = useServerFn(getIntegrations);
  const st = useQuery({ queryKey: ["integrations"], queryFn: () => integ() });
  const tpl = useQuery(templateQuery).data;
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  useEffect(() => { if (tpl) { setSubject(tpl.subject); setBody(tpl.body); } }, [tpl]);

  async function save() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("email_templates").upsert({ user_id: u.user.id, subject, body, updated_at: new Date().toISOString() });
    if (error) toast.error(error.message); else { toast.success("Template saved"); qc.invalidateQueries({ queryKey: ["template"] }); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Connections">
        <div className="space-y-3">
          <Conn icon={Linkedin} name="LinkedIn (OAuth)" value={st.data?.linkedin ? `${st.data.linkedin.name}${st.data.linkedin.email ? ` · ${st.data.linkedin.email}` : ""}` : null} note="Connected through secure LinkedIn sign-in. No password is ever stored." />
          <Conn icon={Mail} name="Gmail (OAuth)" value={st.data?.gmail} note="Connect Gmail to send outreach emails." />
          <p className="text-xs text-muted-foreground">Both accounts are connected by the app owner with OAuth. LinkedIn's API does not allow searching posts, so job search uses labelled demo data.</p>
        </div>
      </Panel>
      <Panel title="Email template" actions={<Button size="sm" variant="ghost" onClick={() => { setSubject(DEFAULT_TEMPLATE.subject); setBody(DEFAULT_TEMPLATE.body); }}>Reset</Button>}>
        <div className="space-y-3">
          <div className="space-y-1"><Label htmlFor="subject">Subject</Label><Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="body">Body</Label><Textarea id="body" rows={14} value={body} onChange={(e) => setBody(e.target.value)} /></div>
          <p className="text-xs text-muted-foreground">Placeholders: {"{{recruiter_name}} {{job_title}} {{company}} {{location}} {{post_url}}"}</p>
          <Button onClick={save}>Save template</Button>
        </div>
      </Panel>
    </div>
  );
}
