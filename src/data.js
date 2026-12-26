// Everything personal lives here. Edit this file to update the site.
export const profile = {
  name: 'Armaan Khan',
  role: 'BE CSE (AI/ML) · Chitkara University · Class of 2029',
  city: 'Chandigarh, India',
  linkedin: 'https://www.linkedin.com/in/armaanthisside/',
  github: 'https://github.com/armaankhan2905',
  leetcode: 'https://leetcode.com/u/armaankhan2905/',
  resume: 'https://armaankhan-portfolio.vercel.app/assets/Armaan_Khan_Resume.pdf',
};

export const semesters = [
  { sem: 1, sgpa: 9.0, cgpa: 9.0, subjects: [
    ['Problem Solving using Python', 'O'], ['Disaster Management', 'O'], ['Linear Algebra and Calculus', 'B'],
    ['Intro to Artificial Intelligence', 'A+'], ['Intro to Web Technologies', 'O'], ['Foundations of Computer Science', 'A+'],
    ['Digital Electronics & Architecture', 'A'], ['Rudiments of AI', 'O'],
  ] },
  { sem: 2, sgpa: 9.7, cgpa: 9.32, subjects: [
    ['Fundamentals of C Programming', 'O'], ['Environmental Studies', 'O'], ['Indian Knowledge System', 'O'],
    ['Discrete Mathematics', 'O'], ['Foundations of AI Algorithms', 'A+'], ['Operating Systems & Linux', 'O'],
    ['Front End Engineering I', 'A+'],
  ] },
  { sem: 3, sgpa: 10.0, cgpa: 9.38, note: 'first result in', subjects: [['Object Oriented Programming', 'O']] },
];

// x: -1 left touchline … 1 right. y: 0 own goal … 1 opponent goal.
export const squad = [
  { name: 'PhishShield', no: 9, pos: 'ST', x: 0, y: 0.92, color: '#ff6f86', tag: 'Explainable phishing & scam detection',
    meta: 'Graviton 2026 · Team The Cupids',
    text: 'Scores messages, emails and links, and shows the evidence behind every verdict. I built the rules, domain, brand and sender checks, and the evidence-gated scoring.',
    tech: ['Python', 'TF-IDF', 'Logistic Regression', 'Gradient Boosting', 'Chrome Extension'],
    repo: 'https://github.com/armaankhan2905/PhishShield', live: 'https://phishshield-1jrz.onrender.com/' },
  { name: 'PrivacyLens', no: 7, pos: 'RW', x: 0.72, y: 0.82, color: '#3fd9c4', tag: 'Redacts private data before AI sees it',
    meta: 'PECathon 2026',
    text: 'A local privacy layer between your data and an AI agent. I built the detection layer, the sanitization pipeline, and the demo server and interface.',
    tech: ['Python', 'PyTorch', 'BERT NER', 'Regex'],
    repo: 'https://github.com/PECathon-2026/PF-NH5DR2', live: 'https://privacylens-demo.onrender.com/' },
  { name: 'AgentGuard', no: 11, pos: 'LW', x: -0.72, y: 0.82, color: '#9be36b', tag: 'A firewall for AI agent tool calls',
    meta: 'AI agent security',
    text: 'Every tool call an agent makes passes a default-deny firewall with policies, an audit trail and prompt-injection scanning.',
    tech: ['Python', 'FastAPI', 'SQLite', 'React', 'TypeScript'],
    repo: 'https://github.com/armaankhan2905/AgentGuard' },
  { name: 'AgentSwarm', no: 14, pos: 'CAM', x: 0, y: 0.64, color: '#ffb454', tag: 'Specialist AI agents that research together',
    meta: 'Multi-agent AI',
    text: 'Splits research across agents for web search, papers, fact-checking and report writing. The playmaker of the side.',
    tech: ['Python', 'Multi-agent AI', 'Web research'],
    repo: 'https://github.com/armaankhan2905/AgentSwarm' },
  { name: 'ClaimSaathi', no: 8, pos: 'CM', x: 0.52, y: 0.55, color: '#6be6b7', tag: 'Insurance claims, explained plainly',
    meta: 'The Builder’s Theory 1.0 · Team OverCooked Brains',
    text: 'A clickable prototype that helps Indian policyholders understand coverage and challenge a rejected claim, in English, Hindi and Hinglish.',
    tech: ['HTML', 'CSS', 'JavaScript'],
    repo: 'https://github.com/armaankhan2905/ClaimSaathi', live: 'https://armaankhan2905.github.io/ClaimSaathi/' },
  { name: 'AirSync', no: 6, pos: 'CM', x: -0.52, y: 0.55, color: '#70a5ff', tag: 'Run slides with hand gestures',
    meta: 'Windows · Computer vision',
    text: 'Touchless control of PowerPoint and Word with gestures, air writing, face authentication and presence detection.',
    tech: ['Python', 'Computer Vision', 'Windows'],
    repo: 'https://github.com/armaankhan2905/AirSync' },
  { name: 'WeatherGuard', no: 3, pos: 'LB', x: -0.8, y: 0.3, color: '#73ddf5', tag: 'Severe-weather early warning prototype',
    meta: 'SIH 2026 · Team SkyVengers',
    text: 'Explores 2–6 hour warnings for thunderstorms, cloudbursts and flash floods, with terrain-aware risk maps. Demos use simulated data.',
    tech: ['React', 'TypeScript', 'FastAPI', 'PyTorch', 'Leaflet'],
    repo: 'https://github.com/armaankhan2905/SkyVengers' },
  { name: 'CTRL-ALT-TRUST', no: 4, pos: 'CB', x: -0.3, y: 0.22, color: '#b892ff', tag: 'Zero trust for a water pipeline',
    meta: 'OT security',
    text: 'A zero-trust security project built around a simulated SCADA water pipeline.',
    tech: ['TypeScript', 'Zero Trust', 'SCADA'],
    repo: 'https://github.com/armaankhan2905/CTRL-ALT-TRUST' },
  { name: 'TextTrace', no: 5, pos: 'CB', x: 0.3, y: 0.22, color: '#ffd166', tag: 'Plagiarism detection in pure Java',
    meta: 'Java · Multithreading',
    text: 'Compares documents with cosine, Jaccard and phrase matching, on a multithreaded server written with the plain JDK.',
    tech: ['Java', 'Streams', 'Multithreading', 'HTTP Server'],
    repo: 'https://github.com/armaankhan2905/plagiarism-detector-java', live: 'https://texttrace-two.vercel.app' },
  { name: 'Mission Control', no: 2, pos: 'RB', x: 0.8, y: 0.3, color: '#f0a4f3', tag: 'A retro productivity dashboard',
    meta: 'Personal productivity OS',
    text: 'Tasks, charts and keyboard shortcuts in a retro interface, with Supabase sign-in or a guest mode.',
    tech: ['JavaScript', 'Vite', 'Supabase'],
    repo: 'https://github.com/armaankhan2905/mission-control' },
];

export const trophies = [
  { title: 'Digital Campus 2.0', sub: 'Google Cloud × Chitkara', result: 'TOP 10', metal: 0xffd25e, note: 'Team PowerRangers finished in the top ten.' },
  { title: 'PECathon 2026', sub: 'PECFEST LOCUS', result: 'TOP 40', metal: 0xdfe6f0, note: 'Team OverCooked Brains, with PrivacyLens.' },
  { title: 'Graviton 2026', sub: 'CGC University, Mohali', result: 'PHISHSHIELD', metal: 0xd98b52, note: 'Team The Cupids built the phishing detector.' },
  { title: 'Hack Helix 2026', sub: 'Thapar Institute', result: 'COMPETED', metal: 0xd98b52, note: 'Team OOPtimal Minds.' },
  { title: 'Builder’s Theory 1.0', sub: 'Nexara AI Club', result: 'CLAIMSAATHI', metal: 0xdfe6f0, note: 'Team OverCooked Brains built the insurance companion.' },
];

export const hackathons = [
  'Digital Campus 2.0 — Top 10', 'PECathon 2026 — Top 40', 'Graviton 2026', 'The Builder’s Theory 1.0',
  'Hack Helix 2026', 'NexHack 2.0', 'Omnirush Agentic Buildathon', 'Build With Bharat 5.0', 'Synapase 3.0',
];

export const certificates = [
  { title: 'Azure Data Fundamentals', by: 'Microsoft · DP-900', date: 'Sep 2026', color: '#1f9c72', url: 'https://www.certiport.com/portal/pages/credentialverification.aspx?code=wBMXG-2FMV' },
  { title: 'Azure AI Fundamentals', by: 'Microsoft', date: 'Nov 2025', color: '#2f8fd0', url: 'https://www.certiport.com/portal/pages/credentialverification.aspx?code=CPGC-uTCL' },
  { title: 'Cybersecurity for Everyone', by: 'University of Maryland · Coursera', date: 'Aug 2026', color: '#d9536d', url: 'https://www.coursera.org/verify/CO542NI79NQ3' },
  { title: 'From Tokens to Transformers', by: 'IIT Guwahati', date: 'Nov 2026', color: '#1d4f8c' },
  { title: 'Claude Code in Action', by: 'Claude Academy', date: 'Oct 2026', color: '#629987', url: 'https://academy.claude.com/verify/60388289ae43975c963069cde4e6b4f5' },
  { title: 'Intro to Model Context Protocol', by: 'Claude Academy', date: 'Oct 2026', color: '#8a6fd1', url: 'https://academy.claude.com/verify/cd75c19483d1ec447d4472ccd3dc8b98' },
  { title: 'Python Fundamentals', by: 'Infosys Springboard', date: 'Oct 2025', color: '#d8962a' },
];

export const skills = [
  { group: 'Languages', color: '#ffd25e', items: ['Python', 'Java', 'C', 'JavaScript', 'TypeScript'] },
  { group: 'Web & Backend', color: '#5ec8ff', items: ['React', 'FastAPI', 'HTML', 'CSS', 'SQLite'] },
  { group: 'AI / ML', color: '#7cf29c', items: ['PyTorch', 'BERT NER', 'Computer Vision', 'Multi-agent AI', 'MCP'] },
  { group: 'Foundations', color: '#ff8fa3', items: ['DSA', 'OOP', 'Linux', 'Azure', 'Cybersecurity'] },
];
