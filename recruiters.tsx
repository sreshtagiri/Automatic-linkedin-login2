import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Plus } from "lucide-react";
import { AppShell, Panel } from "@/components/app/AppShell";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { emailsQuery, recruitersQuery } from "@/lib/queries";
import { isDemoEmail, isValidEmail } from "@/lib/outreach";
import { toCsv } from "@/lib/csv";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/recruiters")({
  head: () => pageHead("Recruiters", "Search, filter and export extracted recruiters."),
  component: () => <AppShell title="Recruiters"><Body /></AppShell>,
});

type Rec = Awaited<ReturnType<NonNullable<typeof recruitersQuery.queryFn>>>[number];

function Body() {
  const qc = useQueryClient();
  const recs = useQuery(recruitersQuery).data ?? [];
  const emails = useQuery(emailsQuery).data ?? [];
  const [q, setQ] = useState("");
  const [company, setCompany] = useState("all");
  const [view, setView] = useState<Rec | null>(null);
  const [adding, setAdding] = useState(false);
  const companies = [...new Set(recs.map((r) => r.company).filter(Boolean))].sort();
  const rows = useMemo(() => recs.filter((r) => (company === "all" || r.company === company) && (!q || `${r.name} ${r.email} ${r.company} ${r.job_title}`.toLowerCase().includes(q.toLowerCase()))), [recs, q, company]);

  function exportCsv() {
    const csv = toCsv(rows.map((r) => ({ name: r.name, email: r.email, company: r.company, job_title: r.job_title, location: r.location, post_url: r.post_url ?? "", email_status: r.email_status, added: r.created_at })));
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "recruiters.csv"; a.click(); URL.revokeObjectURL(url);
  }

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim().toLowerCase();
    if (!isValidEmail(email)) { toast.error("Enter a valid email"); return; }
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("recruiters").insert({ user_id: u.user.id, email, name: String(f.get("name") ?? ""), company: String(f.get("company") ?? ""), job_title: String(f.get("job_title") ?? ""), location: String(f.get("location") ?? ""), post_url: String(f.get("post_url") ?? "") || null });
    if (error) { toast.error(error.code === "23505" ? "This recruiter is already saved" : error.message); return; }
    toast.success("Recruiter added"); setAdding(false); qc.invalidateQueries({ queryKey: ["recruiters"] });
  }

  return (
    <Panel title={`Recruiter database (${rows.length})`} actions={<div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setAdding(true)}><Plus />Add</Button><Button size="sm" onClick={exportCsv} disabled={!rows.length}><Download />Export CSV</Button></div>}>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Input placeholder="Search recruiters…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={company} onValueChange={setCompany}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All companies</SelectItem>{companies.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
      </div>
      <Table>
        <TableHeader><TableRow><TableHead>Recruiter</TableHead><TableHead>Company</TableHead><TableHead>Job title</TableHead><TableHead>Location</TableHead><TableHead>Post</TableHead><TableHead>Email status</TableHead></TableRow></TableHeader>
        <TableBody>
          {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No recruiters yet. <Link to="/search" className="text-primary underline">Run a search</Link>.</TableCell></TableRow>}
          {rows.map((r) => (
            <TableRow key={r.id} className="cursor-pointer" onClick={() => setView(r)}>
              <TableCell><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.email}{isDemoEmail(r.email) && " (demo)"}</div></TableCell>
              <TableCell>{r.company}</TableCell><TableCell>{r.job_title}</TableCell><TableCell>{r.location}</TableCell>
              <TableCell className="max-w-40 truncate text-xs">{r.post_url ?? "—"}</TableCell>
              <TableCell><StatusBadge status={r.email_status} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{view?.name}</DialogTitle></DialogHeader>
          {view && (
            <div className="space-y-2 text-sm">
              {[["Email", view.email], ["Company", view.company], ["Job title", view.job_title], ["Location", view.location], ["Post URL", view.post_url ?? "—"]].map(([k, v]) => <p key={k}><span className="text-muted-foreground">{k}:</span> {v}</p>)}
              <p><span className="text-muted-foreground">Status:</span> <StatusBadge status={view.email_status} /></p>
              <h3 className="pt-2 font-semibold">Email history</h3>
              {emails.filter((e) => e.recruiter_id === view.id).map((e) => <p key={e.id} className="flex justify-between gap-2"><span className="truncate">{e.subject}</span><StatusBadge status={e.status} /></p>)}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add recruiter</DialogTitle></DialogHeader>
          <form onSubmit={add} className="space-y-3">
            {[["name", "Name"], ["email", "Email"], ["company", "Company"], ["job_title", "Job title"], ["location", "Location"], ["post_url", "LinkedIn post URL"]].map(([n, l]) => (
              <div key={n} className="space-y-1"><Label htmlFor={n}>{l}</Label><Input id={n} name={n} required={n === "name" || n === "email"} /></div>
            ))}
            <Button className="w-full">Save recruiter</Button>
          </form>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
