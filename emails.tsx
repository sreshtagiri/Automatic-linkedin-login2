import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Eye, Send } from "lucide-react";
import { AppShell, Panel, StatCard } from "@/components/app/AppShell";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { sendEmails, getIntegrations } from "@/lib/outreach.functions";
import { emailsQuery, recruitersQuery, templateQuery } from "@/lib/queries";
import { fillTemplate, isDemoEmail } from "@/lib/outreach";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/emails")({
  head: () => pageHead("Email Outreach", "Preview and send personalised recruiter emails via Gmail."),
  component: () => <AppShell title="Email Outreach"><Body /></AppShell>,
});

function Body() {
  const qc = useQueryClient();
  const recs = useQuery(recruitersQuery).data ?? [];
  const emails = useQuery(emailsQuery).data ?? [];
  const tpl = useQuery(templateQuery).data;
  const integ = useServerFn(getIntegrations);
  const status = useQuery({ queryKey: ["integrations"], queryFn: () => integ() });
  const send = useServerFn(sendEmails);
  const [sel, setSel] = useState<string[]>([]);
  const [preview, setPreview] = useState<string | null>(null);

  const sentTo = useMemo(() => new Set(emails.filter((e) => e.status === "sent").map((e) => e.to_email.toLowerCase())), [emails]);
  const eligible = recs.filter((r) => !sentTo.has(r.email.toLowerCase()));
  const build = (id: string) => {
    const r = recs.find((x) => x.id === id);
    if (!r || !tpl) return null;
    const vars = { recruiter_name: r.name.split(" ")[0] ?? r.name, job_title: r.job_title, company: r.company, location: r.location, post_url: r.post_url ?? "" };
    return { r, subject: fillTemplate(tpl.subject, vars), body: fillTemplate(tpl.body, vars) };
  };
  const m = useMutation({
    mutationFn: () => send({ data: { items: sel.flatMap((id) => { const b = build(id); return b ? [{ recruiterId: id, subject: b.subject, body: b.body }] : []; }) } }),
    onSuccess: (r) => {
      toast[r.failed ? "warning" : "success"](`${r.sent} sent · ${r.failed} failed · ${r.skipped} duplicates skipped`);
      setSel([]); ["emails", "recruiters", "activities"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    },
    onError: (e) => toast.error(e.message),
  });
  const p = preview ? build(preview) : null;
  const gmail = status.data?.gmail;

  return (
    <>
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Sent" value={emails.filter((e) => e.status === "sent").length} icon={CheckCircle2} />
        <StatCard label="Pending" value={emails.filter((e) => e.status === "pending").length} icon={Clock} />
        <StatCard label="Failed" value={emails.filter((e) => e.status === "failed").length} icon={XCircle} />
      </div>
      <div className={`rounded-xl border p-3 text-sm ${gmail ? "border-success/30 bg-success/10" : "border-warning/40 bg-warning/15"}`}>
        {status.isLoading ? "Checking Gmail connection…" : gmail ? <>Sending from <b>{gmail}</b> via Gmail.</> : <>Gmail is not connected yet — emails will be recorded as failed, never as sent. <Link to="/settings" className="text-primary underline">Connections</Link></>}
        <span className="block text-xs text-muted-foreground">Sample recruiters use @example.com addresses, which are never sent. Add a real recruiter to send for real.</span>
      </div>
      <Panel title={`Ready to email (${eligible.length})`} actions={<Button size="sm" disabled={!sel.length || m.isPending} onClick={() => m.mutate()}><Send />{m.isPending ? "Sending…" : `Send ${sel.length || ""}`}</Button>}>
        <Table>
          <TableHeader><TableRow><TableHead className="w-8"><Checkbox checked={eligible.length > 0 && sel.length === eligible.length} onCheckedChange={(c) => setSel(c ? eligible.map((r) => r.id) : [])} aria-label="Select all" /></TableHead><TableHead>Recruiter</TableHead><TableHead>Job</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {eligible.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No recruiters waiting. Everyone has been emailed, or run a search first.</TableCell></TableRow>}
            {eligible.map((r) => (
              <TableRow key={r.id}>
                <TableCell><Checkbox checked={sel.includes(r.id)} onCheckedChange={(c) => setSel(c ? [...sel, r.id] : sel.filter((x) => x !== r.id))} aria-label={`Select ${r.name}`} /></TableCell>
                <TableCell><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.email}{isDemoEmail(r.email) && " (demo)"}</div></TableCell>
                <TableCell>{r.job_title}<div className="text-xs text-muted-foreground">{r.company}</div></TableCell>
                <TableCell><StatusBadge status={r.email_status} /></TableCell>
                <TableCell><Button size="sm" variant="ghost" onClick={() => setPreview(r.id)}><Eye />Preview</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
      <Panel title="Email history">
        <Table>
          <TableHeader><TableRow><TableHead>To</TableHead><TableHead>Subject</TableHead><TableHead>Status</TableHead><TableHead>Details</TableHead><TableHead>When</TableHead></TableRow></TableHeader>
          <TableBody>
            {emails.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No emails yet.</TableCell></TableRow>}
            {emails.map((e) => (
              <TableRow key={e.id}><TableCell>{e.to_email}</TableCell><TableCell className="max-w-60 truncate">{e.subject}</TableCell><TableCell><StatusBadge status={e.status} /></TableCell><TableCell className="text-xs text-muted-foreground">{e.error ?? "—"}</TableCell><TableCell className="whitespace-nowrap text-xs">{new Date(e.created_at).toLocaleString()}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
      <Dialog open={!!p} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Email preview</DialogTitle></DialogHeader>
          {p && (
            <div className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">To:</span> {p.r.email}</p>
              <p><span className="text-muted-foreground">Subject:</span> <b>{p.subject}</b></p>
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-4 font-sans">{p.body}</pre>
            </div>
          )}
          <DialogFooter><Button onClick={() => { if (preview && !sel.includes(preview)) setSel([...sel, preview]); setPreview(null); }}>Add to send list</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
