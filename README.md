# GetReferrd — AI Resume Tailor for the Indian Job Market

**GetReferrd** helps you get interviews faster by tailoring your resume to any job description in under 2 minutes. Paste a JD, pick your mode, and download a clean ATS-ready PDF — or use your own AI key for unlimited tailoring at zero cost.

🌐 **Live app:** [getreferrd.netlify.app](https://getreferrd.netlify.app)

---

## Screenshots

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Tailor Your Resume — Input
![Tailor Input](docs/screenshots/tailor-input.png)

### Choose Tailoring Mode
![Mode Selection](docs/screenshots/tailor-mode.png)

### Manual Mode — AI Keyword Insights + Live Resume Editor
![Manual Mode](docs/screenshots/tailor-manual.png)

### AI Rewrite — Chat & Live Preview
![AI Rewrite](docs/screenshots/tailor-result.png)

### My Resumes
![My Resumes](docs/screenshots/resumes.png)

### Profile Builder
![Profile](docs/screenshots/profile.png)

### Settings — BYOK & Flexy
![Settings](docs/screenshots/settings.png)

---

## Features

### Two Ways to Tailor
Choose how involved you want AI to be — or switch between modes anytime.

| | Manual Mode | AI Rewrite |
|---|---|---|
| **How it works** | AI extracts JD keywords & insights; you edit your resume | AI reads your profile, picks relevant experience, rewrites bullets |
| **AI involvement** | Analysis only | Full rewrite + chat refinement |
| **Token cost** | Free (no tokens used) | ~6,000 weighted tokens |
| **Best for** | When you want full control | When you want a fast first draft |

### Manual Tailoring
- JD is analysed automatically — keywords, required skills, nice-to-haves, and responsibilities
- Keyword checklist with progress bar — tick off keywords as you add them to your resume
- Your current profile is loaded into a live editable resume
- Zero AI tokens consumed

### AI Rewrite
- AI reads your full profile and selects the most relevant experience entries for the role
- Rewrites bullet points to match JD language and requirements
- Returns a match score, matched/missing keywords, and actionable suggestions
- Chat with the AI to refine any part after the initial rewrite
- Resume is fully editable inline before downloading

### Smart Profile System
- Structured profile with 8 sections: Personal Info, Work Experience, Education, Skills, Projects, Certifications, Job Preferences, and Professional Summary
- Profile completion score — higher completion = better tailoring quality
- Import from existing resume (PDF / DOCX) with AI-powered parsing
- Portfolio URL, LinkedIn, GitHub all linked

### Resume Management
- All tailored resumes saved with ATS match score and keyword tags
- Status tracking: Draft → Applied → Interview → Rejected → Offer
- Download as clean ATS-safe PDF at any time
- Edit and refine previously tailored resumes with the split chat+preview view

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
| AI — tailoring | Anthropic Claude Sonnet / OpenAI GPT-4o-mini |
| AI — parsing | Claude Haiku |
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
2. AI extracts: title, company, keywords, required skills, responsibilities
        ↓
3. Choose your mode:
   ├── Manual: keyword checklist appears, you edit your resume yourself (free)
   └── AI Rewrite: AI reads your profile → rewrites bullets → chat to refine
        ↓
4. Edit inline, download ATS-safe PDF
```

---

## Pricing

| Plan | Cost | What you get |
|---|---|---|
| Free | ₹0 | ~11 AI rewrites (one-time 70k token budget) + unlimited manual tailoring |
| Pro top-up | ₹299/month | +500,000 tokens (~83 AI rewrites/month) |
| BYOK | ₹0 | Unlimited — your Anthropic or OpenAI key, your cost |
| Flexy | ~₹5/tailor | Pay-per-use via phone verification, no subscription |

Manual tailoring (keyword insights without AI rewrite) is **always free**.

---

## Contributing

Issues and PRs welcome. Please open an issue first for larger changes so we can discuss the approach.

---

## License

MIT
