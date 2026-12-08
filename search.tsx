import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Search } from "lucide-react";
import { AppShell, Panel } from "@/components/app/AppShell";
import { DemoBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { runSearch } from "@/lib/outreach.functions";
import { postsQuery } from "@/lib/queries";
import { isUSLocation, isWithin24h, KEYWORDS } from "@/lib/outreach";

export const Route = createFileRoute("/search")({
  head: () => ({ meta: [
    { title: "Job Search – LinkedIn C2C" },
    { name: "description", content: "Search and filter C2C, W2 and full-time job posts." },
    { property: "og:title", content: "Job Search – LinkedIn C2C" },
    { property: "og:description", content: "Search and filter C2C, W2 and full-time job posts." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <AppShell title="Job Search"><SearchBody /></AppShell>,
});

type Stats = { found: number; relevant: number; last24h: number; us: number; extracted: number };

function SearchBody() {
  const qc = useQueryClient();
  const [kw, setKw] = useState<string[]>([...KEYWORDS]);
  const [text, setText] = useState("");
  const [only24, setOnly24] = useState(true);
  const [onlyUS, setOnlyUS] = useState(true);
  const [type, setType] = useState("all");
  const [cat, setCat] = useState("all");
  const [stats, setStats] = useState<Stats | null>(null);
  const run = useServerFn(runSearch);
  const m = useMutation({
    mutationFn: () => run({ data: { keywords: kw } }),
    onSuccess: (s) => { setStats(s); toast.success(`Found ${s.us} US jobs, ${s.extracted} new recruiters`); ["job_posts", "recruiters", "activities"].forEach((k) => qc.invalidateQueries({ queryKey: [k] })); },
    onError: (e) => toast.error(e.message),
  });
  const posts = useQuery(postsQuery).data ?? [];
  const rows = useMemo(() => posts.filter((p) =>
    kw.includes(p.keyword) &&
    (!only24 || isWithin24h(p.posted_at)) &&
    (!onlyUS || isUSLocation(p.location, p.country)) &&
    (type === "all" || p.job_type === type) &&
    (cat === "all" || p.employment_category === cat) &&
    (!text || `${p.title} ${p.company} ${p.content} ${p.location}`.toLowerCase().includes(text.toLowerCase())),
  ), [posts, kw, only24, onlyUS, type, cat, text]);

  return (
    <>
      <Panel title="Search LinkedIn posts" actions={<DemoBadge />}>
        <p className="mb-3 text-sm text-muted-foreground">LinkedIn does not provide a public API for searching posts, so this runs on clearly labelled sample posts. The rest of the pipeline (filtering, extraction, Gmail sending) is real.</p>
        <div className="flex flex-wrap gap-2">
          {KEYWORDS.map((k) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 rounded-full border bg-secondary px-3 py-1.5 text-sm">
              <Checkbox checked={kw.includes(k)} onCheckedChange={(c) => setKw(c ? [...kw, k] : kw.filter((x) => x !== k))} />{k}
            </label>
          ))}
        </div>
        <Button className="mt-4" disabled={!kw.length || m.isPending} onClick={() => m.mutate()}><Search />{m.isPending ? "Searching…" : "Search & extract recruiters"}</Button>
        {stats && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            {[["Posts", stats.found], ["Keyword match", stats.relevant], ["Last 24h", stats.last24h], ["US only", stats.us], ["New recruiters", stats.extracted]].map(([l, v], i) => (
              <span key={l} className="flex items-center gap-2">{i > 0 && <ArrowRight className="size-3 text-muted-foreground" />}<span className="rounded-lg bg-accent px-2.5 py-1 text-accent-foreground"><b>{v}</b> {l}</span></span>
            ))}
          </div>
        )}
      </Panel>
      <Panel title={`Posts (${rows.length})`}>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input placeholder="Search posts…" value={text} onChange={(e) => setText(e.target.value)} className="lg:col-span-2" />
          <Select value={type} onValueChange={setType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All job types</SelectItem><SelectItem value="Contract">Contract</SelectItem><SelectItem value="Full-Time">Full-Time</SelectItem></SelectContent></Select>
          <Select value={cat} onValueChange={setCat}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem><SelectItem value="C2C">C2C</SelectItem><SelectItem value="W2">W2</SelectItem><SelectItem value="Full-Time">Full-Time</SelectItem></SelectContent></Select>
          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-2"><Checkbox checked={only24} onCheckedChange={(c) => setOnly24(!!c)} />24h</label>
            <label className="flex items-center gap-2"><Checkbox checked={onlyUS} onCheckedChange={(c) => setOnlyUS(!!c)} />US only</label>
          </div>
        </div>
        <Table>
          <TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Company</TableHead><TableHead>Location</TableHead><TableHead>Type</TableHead><TableHead>Recruiter</TableHead><TableHead>Posted</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No posts match. Run a search or loosen the filters.</TableCell></TableRow>}
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.title}<div className="text-xs text-muted-foreground">{p.keyword}</div></TableCell>
                <TableCell>{p.company}</TableCell><TableCell>{p.location}</TableCell>
                <TableCell>{p.job_type} · {p.employment_category}</TableCell>
                <TableCell>{p.recruiter_name ?? "—"}<div className="text-xs text-muted-foreground">{p.recruiter_email ?? "No email"}</div></TableCell>
                <TableCell className="whitespace-nowrap text-xs">{new Date(p.posted_at).toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
