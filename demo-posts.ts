import type { RawPost } from "./outreach";

// Clearly labelled sample data used when LinkedIn post search is not available.
const SAMPLES: Array<Omit<RawPost, "posted_at" | "external_id" | "post_url"> & { hoursAgo: number }> = [
  { keyword: "Java Developer C2C", title: "Senior Java Developer (C2C)", company: "Apex Systems", content: "Need Senior Java Developer, Spring Boot, Microservices. C2C ok. Send resumes.", location: "Dallas, TX", country: "US", job_type: "Contract", employment_category: "C2C", recruiter_name: "Priya Sharma", recruiter_email: "priya.sharma@example.com", hoursAgo: 2 },
  { keyword: "Java Developer C2C", title: "Java Full Stack Developer – C2C", company: "TekSystems", content: "Java + React, hybrid, C2C accepted.", location: "Charlotte, NC", country: "US", job_type: "Contract", employment_category: "C2C", recruiter_name: "Michael Brown", recruiter_email: "m.brown@example.com", hoursAgo: 5 },
  { keyword: "Bench", title: "Bench Sales Recruiter – Java consultants available", company: "Cygnus Tech", content: "Our bench: Java, .NET, DevOps consultants available for C2C.", location: "Edison, NJ", country: "US", job_type: "Contract", employment_category: "C2C", recruiter_name: "Rahul Verma", recruiter_email: "rahul@example.com", hoursAgo: 8 },
  { keyword: "Sales", title: "Bench Sales Executive", company: "Nextgen IT", content: "Hiring bench sales executive, US IT staffing.", location: "Austin, TX", country: "US", job_type: "Full-Time", employment_category: "Full-Time", recruiter_name: "Sarah Lee", recruiter_email: "sarah.lee@example.com", hoursAgo: 12 },
  { keyword: "W2", title: "Java Backend Engineer (W2 only)", company: "Insight Global", content: "W2 only, Java 17, Kafka, AWS.", location: "Chicago, IL", country: "US", job_type: "Contract", employment_category: "W2", recruiter_name: "David Kim", recruiter_email: "david.kim@example.com", hoursAgo: 3 },
  { keyword: "Full-Time", title: "Full-Time Java Developer", company: "Capgemini", content: "Full-Time role, Java, Spring, onsite.", location: "Atlanta, GA", country: "US", job_type: "Full-Time", employment_category: "Full-Time", recruiter_name: "Emily Davis", recruiter_email: "emily.davis@example.com", hoursAgo: 20 },
  { keyword: "Hotlist", title: "Daily Hotlist – Java / Python consultants", company: "Sigma Staffing", content: "Hotlist of available consultants on C2C.", location: "Houston, TX", country: "US", job_type: "Contract", employment_category: "C2C", recruiter_name: "Arjun Patel", recruiter_email: "arjun@example.com", hoursAgo: 1 },
  { keyword: "Java Developer C2C", title: "Java Developer C2C – Remote", company: "Infosys", content: "Java developer C2C remote in Canada.", location: "Toronto, ON", country: "Canada", job_type: "Contract", employment_category: "C2C", recruiter_name: "Neha Gupta", recruiter_email: "neha@example.com", hoursAgo: 4 },
  { keyword: "Bench", title: "Bench consultants – Java", company: "Wipro", content: "Bench Java consultants.", location: "Bengaluru, India", country: "India", job_type: "Contract", employment_category: "C2C", recruiter_name: "Kiran Rao", recruiter_email: "kiran@example.com", hoursAgo: 6 },
  { keyword: "W2", title: "Java Developer W2 contract", company: "Randstad", content: "W2 Java developer.", location: "Seattle, WA", country: "US", job_type: "Contract", employment_category: "W2", recruiter_name: "Laura Wilson", recruiter_email: "laura@example.com", hoursAgo: 40 },
  { keyword: "Hotlist", title: "Weekly Hotlist", company: "Vision Infotech", content: "Hotlist with Java devs.", location: "Phoenix, AZ", country: "US", job_type: "Contract", employment_category: "C2C", recruiter_name: "Tom Harris", recruiter_email: null, hoursAgo: 9 },
  { keyword: "Sales", title: "Sales Manager – IT staffing", company: "Robert Half", content: "Sales role, staffing.", location: "Miami, FL", country: "US", job_type: "Full-Time", employment_category: "Full-Time", recruiter_name: "Jessica Moore", recruiter_email: "jessica.moore@example.com", hoursAgo: 30 },
];

export function demoPosts(now: Date): RawPost[] {
  const day = now.toISOString().slice(0, 10);
  return SAMPLES.map(({ hoursAgo, ...p }, i) => ({
    ...p,
    external_id: `demo-${day}-${i}`,
    post_url: `https://www.linkedin.com/feed/ (demo post #${i + 1})`,
    posted_at: new Date(now.getTime() - hoursAgo * 3600 * 1000).toISOString(),
  }));
}
