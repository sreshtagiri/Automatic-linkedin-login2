import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, CheckCircle2, Filter, Globe, Mail, Search } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, Panel, StatCard } from "@/components/app/AppShell";
import { DemoBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { activitiesQuery, emailsQuery, postsQuery, recruitersQuery } from "@/lib/queries";
import { isUSLocation, isWithin24h, KEYWORDS, matchesKeywords } from "@/lib/outreach";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Dashboard – LinkedIn C2C" },
    { name: "description", content: "Overview of job posts, recruiters and outreach emails." },
    { property: "og:title", content: "Dashboard – LinkedIn C2C" },
    { property: "og:description", content: "Overview of job posts, recruiters and outreach emails." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Dashboard,
});

function Dashboard() {
  return <AppShell title="Dashboard" actions={<Button asChild size="sm"><Link to="/search"><Search />Run search</Link></Button>}><DashboardBody /></AppShell>;
}

function DashboardBody() {
  const posts = useQuery(postsQuery).data ?? [];
  const recruiters = useQuery(recruitersQuery).data ?? [];
  const emails = useQuery(emailsQuery).data ?? [];
  const acts = useQuery(activitiesQuery).data ?? [];
  const relevant = posts.filter((p) => matchesKeywords(p, KEYWORDS));
  const us = relevant.filter((p) => isWithin24h(p.posted_at) && isUSLocation(p.location, p.country));
  const sent = emails.filter((e) => e.status === "sent").length;
  const chart = KEYWORDS.map((k) => ({ keyword: k, posts: posts.filter((p) => p.keyword === k).length }));
  return (
    <>
      {posts.some((p) => p.source === "demo") && <p className="flex items-center gap-2 text-sm text-muted-foreground"><DemoBadge /> Job posts are sample data — LinkedIn does not offer a post-search API.</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Posts found" value={posts.length} icon={Briefcase} />
        <StatCard label="Relevant jobs" value={relevant.length} icon={Filter} />
        <StatCard label="US jobs (24h)" value={us.length} icon={Globe} />
        <StatCard label="Recruiter emails" value={recruiters.length} icon={Mail} />
        <StatCard label="Emails sent" value={sent} icon={CheckCircle2} hint="Delivered via Gmail" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Posts by keyword">
          <div className="h-64"><ResponsiveContainer><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="keyword" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="posts" fill="var(--chart-1)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Panel>
        <Panel title="Recent activity">
          {acts.length === 0 ? <p className="text-sm text-muted-foreground">No activity yet. Run a job search to get started.</p> : (
            <ul className="space-y-3">{acts.slice(0, 8).map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm"><span className="min-w-0"><span className="mr-2 rounded bg-accent px-1.5 py-0.5 text-xs capitalize text-accent-foreground">{a.kind}</span>{a.message}</span><span className="shrink-0 text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span></li>
            ))}</ul>
          )}
        </Panel>
      </div>
    </>
  );
}
