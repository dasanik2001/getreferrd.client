import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

// Uses Adzuna Jobs API (free tier: 250 calls/month)
// Sign up at: https://developer.adzuna.com/
const ADZUNA_APP_ID = process.env.ADZUNA_APP_ID ?? "";
const ADZUNA_APP_KEY = process.env.ADZUNA_APP_KEY ?? "";
const ADZUNA_COUNTRY = "in"; // India

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectToDatabase();
  const user = await User.findById((session.user as any).id).lean() as any;
  const prefs = user?.jobPreferences ?? {};

  const companies: string[] = prefs.companies ?? [];
  const roles: string[] = prefs.roles ?? [];
  const locations: string[] = prefs.locations ?? [];
  const yoeMin: number = prefs.yoeMin ?? 0;
  const yoeMax: number = prefs.yoeMax ?? 10;

  if (!companies.length && !roles.length) {
    return NextResponse.json({ jobs: [], message: "Set your job preferences to see recommendations." });
  }

  if (!ADZUNA_APP_ID || !ADZUNA_APP_KEY) {
    return NextResponse.json({ jobs: [], message: "Job search API not configured. Add ADZUNA_APP_ID and ADZUNA_APP_KEY to your environment." });
  }

  try {
    // Build search query from preferences
    const queryParts = [
      ...roles.slice(0, 2),
      ...companies.slice(0, 2),
    ];
    const query = queryParts.join(" OR ");
    const locationQuery = locations[0] ?? "india";

    const url = new URL(`https://api.adzuna.com/v1/api/jobs/${ADZUNA_COUNTRY}/search/1`);
    url.searchParams.set("app_id", ADZUNA_APP_ID);
    url.searchParams.set("app_key", ADZUNA_APP_KEY);
    url.searchParams.set("what", query);
    url.searchParams.set("where", locationQuery);
    url.searchParams.set("results_per_page", "20");
    url.searchParams.set("sort_by", "date");
    url.searchParams.set("content-type", "application/json");

    const res = await fetch(url.toString(), { next: { revalidate: 3600 } }); // cache 1hr
    if (!res.ok) throw new Error(`Adzuna API error: ${res.status}`);

    const data = await res.json();
    const jobs = (data.results ?? []).map((j: any) => ({
      id: j.id,
      title: j.title,
      company: j.company?.display_name ?? "Unknown",
      location: j.location?.display_name ?? "",
      salary: j.salary_min && j.salary_max
        ? `₹${Math.round(j.salary_min / 100000)}–${Math.round(j.salary_max / 100000)} LPA`
        : null,
      description: (j.description ?? "").slice(0, 300),
      url: j.redirect_url,
      postedAt: j.created,
      matchedCompany: companies.some(c => j.company?.display_name?.toLowerCase().includes(c.toLowerCase())),
    }));

    // Sort: matched companies first
    jobs.sort((a: any, b: any) => (b.matchedCompany ? 1 : 0) - (a.matchedCompany ? 1 : 0));

    return NextResponse.json({ jobs, total: data.count ?? jobs.length });
  } catch (err: any) {
    console.error("[jobs/search] error:", err?.message);
    return NextResponse.json({ error: "Failed to fetch jobs. Please try again." }, { status: 500 });
  }
}
