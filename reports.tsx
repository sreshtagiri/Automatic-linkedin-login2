import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { activitiesQuery, emailsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/reports")({
  head: () => pageHead("Activity & Reports", "Search, extraction and email history with success reports."),
  component: () => <AppShell title="Activity & Reports"><Body /></AppShell>,
});

function Body() {
  const acts = useQuery(activitiesQuery).data ?? [];
  const emails = useQuery(emailsQuery).data ?? [];
  const [tab, setTab] = useState("all");
  const counts = ["sent", "failed", "pending"].map((s) => ({ name: s, value: emails.filter((e) => e.status === s).length }));
  const total = emails.length || 1;
  const rows = acts.filter((a) => tab === "all" || a.kind === tab);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
      <Panel title="Success & failure">
        {emails.length === 0 ? <p className="text-sm text-muted-foreground">No emails sent yet.</p> : (
          <>
            <div className="h-56"><ResponsiveContainer><PieChart><Pie data={counts} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>{counts.map((c, i) => <Cell key={c.name} fill={["var(--success)", "var(--destructive)", "var(--warning)"][i]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>
            <p className="text-center text-sm">Success rate <b>{Math.round(((counts[0]?.value ?? 0) / total) * 100)}%</b></p>
          </>
        )}
      </Panel>
      <Panel title="History" actions={<Tabs value={tab} onValueChange={setTab}><TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="search">Searches</TabsTrigger><TabsTrigger value="extraction">Extraction</TabsTrigger><TabsTrigger value="email">Emails</TabsTrigger></TabsList></Tabs>}>
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">Nothing here yet.</p> : (
          <ul className="divide-y">{rows.map((a) => (
            <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm"><span className="min-w-0"><span className="mr-2 rounded bg-accent px-1.5 py-0.5 text-xs capitalize text-accent-foreground">{a.kind}</span>{a.message}</span><span className="shrink-0 text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span></li>
          ))}</ul>
        )}
      </Panel>
    </div>
  );
}
