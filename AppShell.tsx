import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, Briefcase, LayoutDashboard, LogOut, Mail, Menu, Search, Settings, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AuthForm } from "./AuthForm";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/search", label: "Job Search", icon: Search },
  { to: "/recruiters", label: "Recruiters", icon: Users },
  { to: "/emails", label: "Email Outreach", icon: Mail },
  { to: "/reports", label: "Activity & Reports", icon: BarChart3 },
  { to: "/settings", label: "Connections & Template", icon: Settings },
] as const;

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} onClick={onNavigate} activeOptions={{ exact: to === "/" }}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent"
          activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}>
          <Icon className="size-4 shrink-0" />{label}
        </Link>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 px-2">
      <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><Briefcase className="size-4" /></div>
      <div className="leading-tight"><p className="font-bold">LinkedIn C2C</p><p className="text-xs text-muted-foreground">Outreach system</p></div>
    </div>
  );
}

export function AppShell({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const { user, loading } = useAuth();
  const [open, setOpen] = useState(false);
  if (loading) return <div className="grid min-h-screen place-items-center text-muted-foreground">Loading…</div>;
  if (!user) return <AuthForm />;
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 border-r bg-sidebar p-4 lg:flex">
        <Brand />
        <Nav />
        <div className="mt-auto space-y-2 border-t pt-4">
          <p className="truncate px-2 text-xs text-muted-foreground">{user.email}</p>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => supabase.auth.signOut()}><LogOut className="size-4" />Sign out</Button>
        </div>
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 bg-sidebar p-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="space-y-6"><Brand /><Nav onNavigate={() => setOpen(false)} />
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => supabase.auth.signOut()}><LogOut className="size-4" />Sign out</Button>
          </div>
        </SheetContent>
      </Sheet>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b bg-card/90 px-4 py-3 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></Button>
          <h1 className="truncate text-lg font-semibold lg:col-span-1 lg:col-start-1">{title}</h1>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
        <main className="space-y-6 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, hint }: { label: string; value: number | string; icon: typeof Search; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{label}</p><div className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-4" /></div></div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Panel({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"><h2 className="font-semibold">{title}</h2>{actions}</div>
      <div className="p-4">{children}</div>
    </section>
  );
}
