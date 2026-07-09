// Mock data for UI demonstration (replace with real DB calls when backend is connected)

export const mockUser = {
  id: 'user_1',
  fullName: 'Arjun Sharma',
  email: 'arjun@example.com',
  tier: 'free' as const,
};

export const mockTokenBudget = {
  totalAllocated: 50000,
  totalUsed: 17500,
  periodEnd: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString(),
};

export const mockResumes = [
  {
    id: 'resume_1',
    jdUrl: 'https://jobs.lever.co/razorpay/senior-backend',
    jdExtracted: { job_title: 'Senior Backend Engineer', company: 'Razorpay', location: 'Bengaluru' },
    matchScore: 87,
    keywordsMatched: ['Node.js', 'PostgreSQL', 'AWS', 'REST APIs', 'Microservices'],
    keywordsMissing: ['Kubernetes', 'Redis'],
    suggestions: ['Add Kubernetes to skills if you have experience', 'Mention Redis usage in your projects'],
    status: 'applied',
    createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: 'resume_2',
    jdUrl: 'https://boards.greenhouse.io/stripe/jobs/pm',
    jdExtracted: { job_title: 'Product Manager', company: 'Stripe', location: 'Remote' },
    matchScore: 72,
    keywordsMatched: ['Product Strategy', 'Roadmap', 'Stakeholder Management'],
    keywordsMissing: ['Payments', 'B2B SaaS', 'SQL'],
    suggestions: ['Highlight any fintech or payments-adjacent experience', 'Add SQL to your technical skills'],
    status: 'draft',
    createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: 'resume_3',
    jdUrl: 'https://careers.google.com/jobs/swe',
    jdExtracted: { job_title: 'Software Engineer', company: 'Google', location: 'Hyderabad' },
    matchScore: 91,
    keywordsMatched: ['Python', 'Algorithms', 'Distributed Systems', 'Go', 'Cloud'],
    keywordsMissing: ['Bigtable'],
    suggestions: ['Mention any experience with large-scale data storage'],
    status: 'interview',
    createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
  },
];

export const mockProfile = {
  completionPct: 65,
  headline: 'Full Stack Engineer | 3 years | React + Node.js',
  city: 'Bengaluru',
  yearsExperience: 3,
  employmentStatus: 'employed',
};
