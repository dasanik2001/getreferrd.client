import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { feedback_type, comment, rating, resume_id, got_callback } = body;

    // In production: save to DB, route to Notion board
    console.log("Feedback received:", { feedback_type, comment, rating, resume_id, got_callback });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}
