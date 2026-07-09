import type { ResumeData } from "@/components/ResumeEditor";

export const ANIK_RESUME: ResumeData = {
  name: "Anik Das",
  contact: {
    phone: "+91 9903028343",
    email: "anikdas.2113@gmail.com",
    linkedin: "linkedin/Anik-Das",
    github: "github/Anik-Das",
    leetcode: "leetcode/dasanik2001",
  },
  experience: [
    {
      company: "Qualcomm",
      role: "Software Engineer",
      location: "Bengaluru, Karnataka",
      period: "April 2026 – Present",
      bullets: [
        "Contributing to a kernel-test platform, with automated test case evaluation using Python/Bash scripts.",
        "Working on kernel-level benchmarking and profiling tools such as lmbench, gdb and rastools for ARM-based systems.",
        "Contributing to internal performance validation and evaluation pipelines by developing Python scripts utilising OOPs methodology.",
        "Exploring server-grade chiplet architecture alongside low-level kernel internals for ARM-based CPUs.",
      ],
    },
    {
      company: "Samsung Semiconductor India Research",
      role: "Senior Engineer",
      location: "Bengaluru, Karnataka",
      period: "Jan 2025 – April 2026",
      bullets: [
        "Designed and contributed to a modular full-stack configuration platform, emphasizing scalable service architecture, concurrent workflows, and extensible backend components using Node.js and distributed data handling patterns.",
        "Developed automation pipelines for firmware validation using Python and Bash, improving system reliability and enabling reproducible testing across environments.",
        "Built low-level debugging and validation tools using Python integrated with QEMU-based emulation, accelerating root-cause analysis in multi-component systems.",
        "Enhanced test infrastructure using Pytest and GoogleTest, improving early-stage validation, fault detection, and system robustness.",
      ],
    },
    {
      company: "ADS Web Solutions",
      role: "Software Engineer (MERN Stack)",
      location: "Kolkata, West Bengal",
      period: "Jun 2022 – Mar 2023",
      bullets: [
        "Developed backend systems for a scalable Learning Management System, focusing on API efficiency, modularity, and system reliability for 1,500+ users.",
        "Designed an automated OCR-based evaluation pipeline using Python and OpenCV, optimizing throughput and reducing manual workload by 70%.",
        "Improved system performance and data flow through debugging, optimization, and collaboration across distributed frontend/backend components.",
      ],
    },
  ],
  education: [
    {
      institution: "National Institute of Technology, Warangal",
      degree: "Master of Technology in Computer Science and Engineering",
      period: "2023 – 2025",
      grade: "8.55 CGPA",
    },
    {
      institution: "RCC Institute of Information Technology, Kolkata",
      degree: "Bachelor of Technology in Computer Science and Engineering",
      period: "2019 – 2023",
      grade: "9.25 CGPA",
    },
  ],
  projects: [
    {
      title: "Transfera - P2P File Sharing System",
      githubUrl: "https://github.com/Anik-Das/transfera",
      bullets: [
        "Built a peer-to-peer file sharing server in C++ enabling file transfer across networked systems.",
        "Implemented multithreaded socket handling and concurrent client communication using low-level networking concepts.",
        "Worked with concepts like thread pools, WebSockets, synchronization, and concurrent request handling.",
      ],
    },
    {
      title: "RealCode - Coding Together",
      githubUrl: "https://github.com/Anik-Das/realcode",
      bullets: [
        "Built an interactive real-time coding environment using Monaco editor and WebSockets.",
        "Enabled concurrent editing and sharing, mimicking distributed system use cases.",
      ],
    },
  ],
  skills: {
    "Programming Languages": "C, C++, Java, Python, JavaScript",
    "Technologies / Frameworks": "HTML, CSS, React.js, Node.js, ExpressJS, Bootstrap, Axios, JWT, Flask, QEMU",
    "OS & System Software Engineering": "Unix/Linux (System Programming, Shell), Multithreading, OS Internals",
    "Databases": "MySQL, MongoDB, Firebase Firestore",
    "Tools / Hosting": "Git/GitHub, AWS, VS Code, Jupyter Notebook",
    "Testing & Automation": "Selenium, PyTest, Postman",
  },
  achievements: [
    "Research Paper Published at MDPI Sensors | Springer Nature | Wiley Expert Systems | BenchCouncil TBench",
    "Ranked 4th across 100+ submissions in Hyland Hack organized by Hyland Software",
    "Secured place among top 5 Finalists, across PAN India at Smart India Hackathon 2022 (out of 20,000 submissions)",
  ],
};

export function tailorResumeForJD(base: ResumeData, jdKeywords: string[]): ResumeData {
  // In production this is done by the AI. Here we return the base with minor adaptations.
  return { ...base };
}
