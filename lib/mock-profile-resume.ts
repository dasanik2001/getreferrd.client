import type { ResumeData } from "@/components/ResumeEditor";

export const ARJUN_RESUME: ResumeData = {
  name: "Arjun Sharma",
  contact: {
    phone: "+91 98765 43210",
    email: "arjun.sharma@gmail.com",
    linkedin: "linkedin.com/in/arjunsharma",
    github: "github.com/arjunsharma",
  },
  experience: [
    {
      company: "Razorpay",
      role: "Senior Software Engineer",
      location: "Bengaluru, India",
      period: "Aug 2022 – Present",
      bullets: [
        "Architected microservices platform handling 12M+ transactions/day using Node.js and Kafka",
        "Reduced API p99 latency from 380ms to 95ms by introducing Redis caching and connection pooling",
        "Led a team of 5 engineers to migrate legacy monolith to Docker-based microservices on AWS ECS",
        "Built real-time payment analytics dashboard with PostgreSQL read replicas and Grafana",
        "Owned on-call rotation; drove MTTR down by 40% by improving alerting and runbooks",
      ],
    },
    {
      company: "Swiggy",
      role: "Software Engineer – Backend",
      location: "Bengaluru, India",
      period: "Jul 2020 – Jul 2022",
      bullets: [
        "Developed order-routing engine in Go, processing 300k orders/hour with <50ms SLA",
        "Integrated third-party logistics APIs (Dunzo, Porter) using REST and gRPC",
        "Improved PostgreSQL query performance by 60% via indexing strategy and EXPLAIN analysis",
        "Implemented distributed tracing with Jaeger across 8 microservices",
      ],
    },
    {
      company: "Incedo Inc.",
      role: "Associate Software Engineer",
      location: "Gurugram, India",
      period: "Jul 2018 – Jun 2020",
      bullets: [
        "Built RESTful APIs for a US healthcare client using Node.js and Express",
        "Wrote unit and integration tests achieving 85% code coverage with Jest and Supertest",
        "Worked in Agile sprints, delivering features on 2-week release cycles",
      ],
    },
  ],
  education: [
    {
      institution: "IIT Roorkee",
      degree: "B.Tech, Computer Science and Engineering",
      period: "2014 – 2018",
      grade: "8.4 / 10 CGPA",
    },
  ],
  projects: [
    {
      title: "FinFlow — Open-source Budget Tracker",
      githubUrl: "github.com/arjunsharma/finflow",
      liveUrl: "finflow.arjun.dev",
      bullets: [
        "Next.js + Prisma + PostgreSQL app with 900+ GitHub stars",
        "Supports bank SMS parsing, category auto-tagging, and monthly reports",
        "Deployed on Railway with CI/CD via GitHub Actions",
      ],
    },
    {
      title: "Real-time Collaborative Code Editor",
      githubUrl: "github.com/arjunsharma/collab-code",
      bullets: [
        "WebSocket-based editor using Yjs CRDTs for conflict-free concurrent editing",
        "Supports 20+ languages via Monaco Editor; Docker-based isolated execution sandbox",
      ],
    },
  ],
  skills: {
    Languages: "JavaScript, TypeScript, Go, Python, SQL",
    Frameworks: "Node.js, Express, NestJS, Next.js, React",
    "Databases & Cache": "PostgreSQL, MongoDB, Redis, Elasticsearch",
    "Cloud & DevOps": "AWS (ECS, Lambda, S3, RDS), Docker, Kubernetes, Terraform, GitHub Actions",
    "Tools & Practices": "Kafka, gRPC, REST, Jaeger, Grafana, Agile, TDD",
  },
  achievements: [
    "Ranked in top 3% on LeetCode with 900+ problems solved",
    "Winner, Razorpay internal hackathon 2023 — built fraud-detection microservice in 48 hours",
    "GATE CS 2018 — All India Rank 412",
    "Open-source contributor to Prisma ORM (3 merged PRs)",
  ],
};
