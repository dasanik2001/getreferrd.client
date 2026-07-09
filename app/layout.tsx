import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "GetReferrd — AI Resume Tailor for Indian Job Seekers",
  description:
    "AI-powered resume tailoring that matches your resume to any job description. ATS-optimised, keyword-matched, download in 2 minutes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
