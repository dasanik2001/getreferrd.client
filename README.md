# GetReferrd — AI Resume Tailor for the Indian Job Market

**GetReferrd** helps you get interviews faster by tailoring your resume to any job description in under 2 minutes. Paste a JD, let AI analyse it against your profile, then use the chat to apply any change — or edit directly.

🌐 **Live app:** [getreferrd.netlify.app](https://getreferrd.netlify.app)

---

## Features

### Analyse & Chat-Edit Tailoring
- Paste a job URL and the full JD text
- AI (Claude Haiku) extracts title, company, keywords, required skills, and responsibilities
- Your current profile is loaded into a live resume editor — no rewrite unless you ask
- Match score, matched/missing keywords shown upfront
- **Chat with AI** to apply any specific change — only what you ask gets updated
- Quick-edit suggestion chips for one-click common improvements
- All changes auto-saved back to the resume record

### Smart Profile System
- Structured profile with 8 sections: Personal Info, Work Experience, Education, Skills, Projects, Certifications, Job Preferences, and Professional Summary
- Profile completion score — higher completion = better tailoring quality
- Import from existing resume (PDF / DOCX) with AI-powered parsing

### Live Resume Editor
- Click any text to edit inline
- Add or remove bullet points in any experience or project entry
- Add Achievements and Publications sections
- AI-rewritten bullets highlighted in green
- Download as clean ATS-safe PDF (single page, print-isolated)

### Resume Management
- All tailored resumes saved with ATS match score and keyword tags
- Status tracking: Draft → Applied → Interview → Rejected → Offer
- Delete resumes you no longer need
- Reopen any saved resume to continue editing with AI chat

### Token Budget & BYOK
- **Free tier:** 70,000 weighted tokens one-time (~11 AI rewrites)
- **Bring your own Anthropic key:** unlimited tailoring, charges go directly to your Anthropic account
- **Bring your own OpenAI key:** use GPT-4o-mini as the tailoring engine instead
- **Flexy:** pay-per-use via phone OTP verification (~₹5/tailor)
- Live token bar on every tailoring page — always know how many resumes you have left

### Job Alerts
- Save job searches and get notified when matching roles appear

### Settings
- Manage Anthropic and OpenAI API keys (stored encrypted, never returned in full)
- Phone verification for Flexy pay-per-use access
- Account overview with plan badge

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Auth | NextAuth v4 — Google OAuth + credentials |
| Database | MongoDB via Mongoose |
| AI — tailoring & chat | Anthropic Claude Sonnet |
| AI — JD parsing & analysis | Claude Haiku |
| PDF parsing | unpdf |
| DOCX parsing | mammoth |
| Styling | Tailwind CSS |
| Deployment | Netlify |

---

## Getting Started (Local Dev)

### Prerequisites
- Node.js 18+
- MongoDB connection string
- Anthropic API key (or OpenAI key)

### Setup

```bash
git clone https://github.com/dasanik2001/getreferrd.git
cd getreferrd
npm install
```

Create a `.env.local` file:

```env
MONGODB_URI=your_mongodb_connection_string
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# AI
ANTHROPIC_API_KEY=your_anthropic_key
OPENAI_API_KEY=your_openai_key   # optional

# Email verification
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SMTP_FROM=noreply@getreferrd.com

# Flexy (MSG91 OTP)
MSG91_AUTH_KEY=your_msg91_key
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## How It Works

```
1. Paste a job URL + full JD text
        ↓
2. AI (Haiku) extracts: title, company, keywords, required skills
        ↓
3. Your profile is loaded as-is into the live resume editor
   + Match score, missing keywords, and suggestions shown
        ↓
4. Chat with AI to apply specific changes (only what you ask)
   OR edit bullets/sections directly inline
        ↓
5. All edits auto-saved → download ATS-safe single-page PDF
```

---

## Pricing

| Plan | Cost | What you get |
|---|---|---|
| Free | ₹0 | ~11 AI rewrites (one-time 70k token budget) |
| Pro top-up | ₹299/month | +500,000 tokens (~83 AI rewrites/month) |
| BYOK | ₹0 | Unlimited — your Anthropic or OpenAI key, your cost |
| Flexy | ~₹5/tailor | Pay-per-use via phone verification, no subscription |

---

## Contributing

Issues and PRs welcome. Please open an issue first for larger changes so we can discuss the approach.

---

## License

MIT
