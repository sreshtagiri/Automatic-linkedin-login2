// Client-safe pipeline logic: keyword, 24h and US filtering, template filling.
export const KEYWORDS = ["Java Developer C2C", "Bench", "Sales", "W2", "Full-Time", "Hotlist"] as const;

export const DEMO_EMAIL_DOMAINS = ["example.com", "example.org", "example.net"];

export const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC",
];

export type RawPost = {
  external_id: string;
  keyword: string;
  title: string;
  company: string;
  content: string;
  location: string;
  country: string;
  job_type: string;
  employment_category: string;
  recruiter_name: string | null;
  recruiter_email: string | null;
  post_url: string | null;
  posted_at: string;
};

export function isWithin24h(postedAt: string, now: Date = new Date()): boolean {
  const t = new Date(postedAt).getTime();
  const diff = now.getTime() - t;
  return diff >= 0 && diff <= 24 * 60 * 60 * 1000;
}

export function isUSLocation(location: string, country: string): boolean {
  const c = country.trim().toLowerCase();
  if (["us", "usa", "united states", "united states of america"].includes(c)) return true;
  if (c) return false;
  const loc = location.toUpperCase();
  if (/\b(USA|UNITED STATES)\b/.test(loc)) return true;
  const m = loc.match(/,\s*([A-Z]{2})\b/);
  return m?.[1] ? US_STATES.includes(m[1]) : false;
}

export function matchesKeywords(post: Pick<RawPost, "title" | "content" | "keyword">, keywords: readonly string[]): boolean {
  const hay = `${post.title} ${post.content} ${post.keyword}`.toLowerCase();
  return keywords.some((k) => hay.includes(k.toLowerCase()));
}

export function isValidEmail(email: string | null | undefined): email is string {
  return !!email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isDemoEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return DEMO_EMAIL_DOMAINS.includes(domain);
}

export type TemplateVars = {
  recruiter_name: string;
  job_title: string;
  company: string;
  location: string;
  post_url: string;
};

export function fillTemplate(text: string, vars: TemplateVars): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, key: string) => {
    const v = (vars as Record<string, string>)[key];
    return v === undefined ? all : v;
  });
}

export const DEFAULT_TEMPLATE = {
  subject: "Interested in the {{job_title}} role at {{company}}",
  body: `Hi {{recruiter_name}},

I came across your post about the {{job_title}} position at {{company}} ({{location}}) and would love to be considered.

I'm an experienced Java developer available on C2C / W2 and can start immediately. My resume is attached on request, and I'm happy to share references.

Could we set up a quick call this week?

Thank you,
[Your Name]
[Phone] | [LinkedIn profile]

Post: {{post_url}}`,
};
