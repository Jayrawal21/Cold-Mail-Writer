'use strict';

// ── HELPERS ──────────────────────────────────────
const $ = id => document.getElementById(id);
const QA = s => document.querySelectorAll(s);
const rand = arr => arr[Math.floor(Math.random() * arr.length)];
function randN(arr, n) {
  const c = [...arr], o = [];
  for (let i = 0; i < n && c.length; i++) o.push(c.splice(Math.floor(Math.random() * c.length), 1)[0]);
  return o;
}
function toast(msg, dur = 2800) {
  const t = $('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), dur);
}




// ── CONFIG ──────────────────────────────────────
function getKey() {
  return (typeof APP_CONFIG !== 'undefined' ? APP_CONFIG.GK : '') ||
         localStorage.getItem('cm_user_api_key') || '';
}
let selectedTone    = 'professional';
let selectedSkills  = [];
let generatedMail   = '';
let generatedSubj   = '';
let currentPage     = 'pg-land';
let currentFStep    = 1;
let historyList     = JSON.parse(localStorage.getItem('cm_history') || '[]');

const SKILLS = {
  tech: [
    'Python', 'JavaScript', 'React.js', 'Node.js', 'Java', 'C++', 'TypeScript', 'SQL',
    'Docker', 'AWS', 'Git', 'Data Structures & Algorithms', 'Machine Learning', 'TensorFlow',
    'System Design', 'REST APIs', 'HTML/CSS', 'MongoDB', 'PostgreSQL', 'Kubernetes',
    'Linux', 'PyTorch', 'Pandas', 'Microservices', 'Next.js', 'Flutter'
  ],
  design: [
    'Figma', 'UI/UX Design', 'User Research', 'Wireframing', 'Prototyping', 'Adobe XD',
    'Design Systems', 'Responsive Web Design', 'User Testing'
  ],
  biz: [
    'Business Analysis', 'Product Management', 'Agile / Scrum', 'Data Analytics',
    'Project Management', 'Digital Marketing', 'Financial Modeling', 'Client Relations',
    'Growth Strategy', 'SEO', 'Communication'
  ]
};


// ── DATASETS FOR AUTOCOMPLETE & SUGGESTIONS ─────────────
const DEGREES = [
  'B.Tech',
  'B.E.',
  'B.Sc',
  'BCA',
  'M.Tech',
  'MBA',
  'MCA',
  'M.Sc',
  'BBA',
  'B.Com',
  'Ph.D.',
  'Diploma in Engineering',
  'B.Arch',
  'B.Des',
  'M.Des'
];

const SPECS = [
  'Computer Science & Engineering',
  'Artificial Intelligence & Data Science',
  'Information Technology',
  'Electronics & Communication (ECE)',
  'Mechanical Engineering',
  'Electrical & Electronics (EEE)',
  'Data Analytics / Data Science',
  'Cyber Security & Digital Forensics',
  'Cloud Computing & DevOps',
  'Software Engineering',
  'Finance & Financial Markets',
  'Marketing & Business Analytics',
  'Human Resource Management (HR)',
  'Civil Engineering',
  'Biotechnology / Bioinformatics'
];

const ROLES = [
  'Software Development Engineer (SDE)',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'AI / ML Engineer',
  'Product Management Intern / Associate',
  'DevOps & Cloud Engineer',
  'UI/UX Designer',
  'Data Analyst',
  'Cyber Security Analyst',
  'Mobile App Developer (Flutter/React Native)',
  'QA / Software Tester',
  'Business Analyst',
  'HR Recruiter / HR Generalist'
];

const ALL_SKILLS = [
  'Python', 'JavaScript', 'React.js', 'Node.js', 'Java', 'C++', 'TypeScript', 'SQL',
  'Docker', 'AWS', 'Git', 'Data Structures & Algorithms', 'Machine Learning', 'TensorFlow',
  'System Design', 'REST APIs', 'HTML/CSS', 'MongoDB', 'PostgreSQL', 'Kubernetes',
  'Linux', 'Figma', 'Agile / Scrum', 'PyTorch', 'Pandas', 'Microservices', 'Next.js',
  'Flutter', 'Go (Golang)', 'GraphQL', 'Swift', 'TailwindCSS', 'SciKit-Learn', 'Firebase',
  'Spring Boot', 'Express.js', 'CI/CD Pipelines', 'Object-Oriented Programming (OOP)',
  'Solidity / Web3', 'Cyber Security', 'Network Security', 'NoSQL Databases', 'Cloud Architecture'
];


// ── API KEY HELPERS ─────────────────────────────
function promptSetAPIKey() {
  const currentKey = localStorage.getItem('cm_user_api_key') || '';
  const val = prompt('🔑 Enter your Google Gemini API Key (starts with AIza...):\n\nGet a free key at: aistudio.google.com\nPaste your key below:', currentKey);
  if (val !== null) {
    if (val.trim()) {
      localStorage.setItem('cm_user_api_key', val.trim());
      document.getElementById('api-banner').style.display = 'none';
      toast('✅ Gemini API Key saved! Real AI emails now enabled.');
    } else {
      localStorage.removeItem('cm_user_api_key');
      toast('🗑 API Key cleared. Running in template mode.');
      checkApiKeyBanner();
    }
  }
}

function checkApiKeyBanner() {
  const key = getKey();
  const banner = document.getElementById('api-banner');
  if (!banner) return;
  if (!key) { banner.style.display = 'block'; }
  else       { banner.style.display = 'none'; }
}

// ── CALL AI ─────────────────────────────────────
async function callAI(prompt, systemPrompt, temperature = 1.0) {
  const key = getKey();
  if (!key) throw new Error('no_key');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature, maxOutputTokens: 1024 }
  };
  const res  = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('empty_response');
  return text.trim();
}

// ═══════════════════════════════════════════════
//   EMAIL GENERATION ENGINE — PROFESSIONAL GRADE
// ═══════════════════════════════════════════════

async function generateEmailWithAI(params) {
  const { name, role, college, company, jobtitle, recname, purpose, skills, achievement, tone } = params;

  const purposeMap = {
    internship:         'internship application',
    'full-time job':    'full-time job application',
    'campus placement': 'campus placement application',
    networking:         'professional networking outreach',
    mentorship:         'mentorship request',
    freelance:          'freelance collaboration proposal',
    research:           'research collaboration inquiry',
  };
  const purpLabel = purposeMap[purpose] || purpose;
  const skillStr  = skills.length ? skills.join(', ') : 'relevant technical skills';
  const achLine   = achievement
    ? `Notable achievement: ${achievement}`
    : 'No specific achievement — infer strong capability from skills, show concrete project mindset.';

  const toneGuide = {
    professional: 'formal, polished, crisp — like a senior engineer writing to a CTO',
    confident:    'bold, direct, self-assured without bragging — commands attention immediately',
    friendly:     'warm and human, like talking to a smart colleague at a networking event',
    concise:      'brutally concise — every word earns its place, nothing wasted',
    enthusiastic: 'energetic and passionate but deeply professional — genuine excitement',
  }[tone] || 'professional and polished';

  // Random structural variant on every single call
  const structVariants = ['CLASSIC_4PARA', 'HOOK_FIRST', 'ACHIEVEMENT_LED', 'QUESTION_OPENER', 'STORY_OPENER'];
  const chosenStructure = structVariants[Math.floor(Math.random() * structVariants.length)];

  const structureMap = {
    CLASSIC_4PARA:    `Para 1 — Direct intro: who the candidate is + what role they want (NO "My name is", start differently)\nPara 2 — Concrete proof: specific experience, projects, results from their skills\nPara 3 — Company hook: a specific, genuine reason why THIS company\nPara 4 — Low-friction CTA: request 15 minutes, offer resume`,
    HOOK_FIRST:       `Para 1 — Bold attention hook: a striking statement/observation about the industry/role, then connect to who the candidate is\nPara 2 — Proof of capability: concrete evidence through projects or achievements\nPara 3 — Why this company + what the candidate uniquely brings\nPara 4 — Specific, actionable CTA`,
    ACHIEVEMENT_LED:  `Para 1 — Lead DIRECTLY with the achievement or a concrete result — this is the hook, then introduce who they are\nPara 2 — Full context: degree, role they want, skills that back it up\nPara 3 — Company fit and unique value\nPara 4 — Confident CTA`,
    QUESTION_OPENER:  `Para 1 — Open with a short rhetorical question related to the role that the candidate's skills answer, then pivot to who they are\nPara 2 — Detailed proof: skills, experience, projects\nPara 3 — Why this company specifically\nPara 4 — Direct, confident CTA`,
    STORY_OPENER:     `Para 1 — A 2-sentence micro-story showcasing the candidate's mindset, then connect to who they are and the role\nPara 2 — Concrete skills and achievements that back up the story\nPara 3 — Company-specific fit and genuine interest\nPara 4 — Warm but direct CTA`,
  };

  const sys = `You are a world-class cold email writer and career strategist. Your emails have helped thousands of candidates land interviews at Google, Microsoft, Atlassian, Wipro, TCS, startups, and top firms globally.

YOUR WRITING STYLE:
- You write with the precision of a lawyer, the creativity of a copywriter, and the warmth of a mentor
- Every email feels 100% human — not AI-generated, not templated
- You vary sentence structure, rhythm, and vocabulary every single time
- You NEVER start with "My name is", "I hope", "I am writing to", or any cliché opener
- You create genuine emotional pull — the recruiter finishes reading and thinks "I want to meet this person"
- You use specific, concrete language — never vague words like "passionate" or "hardworking"

FORBIDDEN phrases (never use):
"I hope this email finds you well" / "I am writing to express my interest" / "My name is [X] and I am" / "I am passionate about" / "I am a hardworking individual" / "Please find attached" / "I am a quick learner"

REQUIRED qualities:
- Subject line: specific, intriguing, makes recruiter want to open it
- Opening line: hooks the reader immediately — no warm-up sentences
- Proof over claims: show results, projects — not "I'm skilled at X"
- Company mention: must feel researched, not generic
- CTA: specific, low-friction, confident

STRUCTURE TO USE: ${chosenStructure}
${structureMap[chosenStructure]}

FORMAT YOUR RESPONSE EXACTLY AS:
Subject: [compelling subject line — 8-12 words, specific]
---
[Full email body starting with: Dear ${recname || 'Hiring Team'},]

Body: 160-220 words
End with: [One genuine closing line]\n[Sign-off],\n${name}\n${role}${college ? ' | ' + college : ''}

DO NOT include any explanation or notes outside the email format.
DO NOT use asterisks, bullet points, or markdown in the email body.`;

  const prompt = `Write a high-converting cold email for a ${purpLabel}. Make every sentence earn its place.

CANDIDATE DETAILS:
Name: ${name}
Qualification: ${role}${college ? ' from ' + college : ''}
Target Company: ${company}
Target Role: ${jobtitle}
Recipient: ${recname || 'Hiring Team'}
Key Skills: ${skillStr}
${achLine}
Tone: ${toneGuide}
Template: ${chosenStructure}

CRITICAL:
1. Opening line must immediately intrigue — recruiter must want to read the next line
2. Reference ${company} specifically — why THIS company, not any company
3. ${achievement ? `"${achievement}" is gold — build real credibility around it` : `Use skills (${skillStr}) to build concrete, believable proof`}
4. CTA: bold but low-friction — ask for 15 minutes or a reply
5. Leave the recruiter thinking: "This person is different. I should respond."
6. No clichés. Sound like a confident professional who respects the recruiter's time.`;

  const raw = await callAI(prompt, sys, 1.1);
  const subjectMatch = raw.match(/Subject:\s*(.+?)(?:\n|$)/i);
  const dashIdx      = raw.indexOf('---');
  const subject = subjectMatch ? subjectMatch[1].trim() : `${jobtitle} — ${name} | ${role}`;
  const body    = dashIdx > -1 ? raw.slice(dashIdx + 3).trim() : raw.replace(/Subject:.+\n?/i, '').trim();
  return { subject, body: body || raw };
}

// ═══════════════════════════════════════════════
//   FALLBACK ENGINE — HIGH QUALITY, HIGH VARIATION
//   3 structural templates × 8-12 variants per section
//   Produces genuinely different emails every call
// ═══════════════════════════════════════════════
function buildLocalEmail(params) {
  const { name, role, college, email, company, jobtitle, recname, purpose, skills, achievement, tone } = params;

  const firstName   = (recname || 'Hiring Team').split(' ')[0];
  const colPipe     = college ? ` | ${college}` : '';
  const colFrom     = college ? ` from ${college}` : '';
  const picked      = randN(skills, Math.min(skills.length, Math.floor(Math.random() * 2) + 3));
  const skillStr    = picked.length ? picked.join(', ') : 'software development';
  const skill1      = picked[0] || 'software development';
  const skill2      = picked[1] || picked[0] || 'problem-solving';
  const twoSkills   = picked.slice(0, 2).join(' and ') || skillStr;
  const threeSkills = picked.slice(0, 3).join(', ') || skillStr;

  const templateIdx = Math.floor(Math.random() * 3);

  const purposeLabel = {
    internship: 'Internship', 'full-time job': 'Application',
    'campus placement': 'Placement', networking: 'Introduction',
    mentorship: 'Mentorship', freelance: 'Freelance', research: 'Research',
  }[purpose] || 'Application';

  // 10 subject line variants
  const subjects = [
    `${jobtitle} ${purposeLabel} — ${name}${colPipe}`,
    `${name} | ${role} → ${jobtitle} at ${company}`,
    `${jobtitle} candidate with hands-on ${skill1} experience — ${name}`,
    `Pursuing ${jobtitle} at ${company} | ${name}${colPipe}`,
    `${company} ${jobtitle}: ${name}'s ${purposeLabel}`,
    `${name} — ${jobtitle} ${purposeLabel}${colPipe}`,
    `Strong ${skill1} background for ${jobtitle} role — ${name}`,
    `${purposeLabel}: ${jobtitle} at ${company} | ${name}`,
    achievement ? `${achievement.split(' ').slice(0,5).join(' ')}… → ${company}` : `${name} | ${jobtitle} at ${company}`,
    `${jobtitle} at ${company} — ${name} | ${role}`,
  ];
  const subject = rand(subjects);

  const greeting = ({ professional:`Dear ${firstName},`, confident:`Hi ${firstName},`, friendly:`Hi ${firstName},`, concise:`Hi ${firstName},`, enthusiastic:`Dear ${firstName},` }[tone]) || `Dear ${firstName},`;

  const so = ({ professional:'Sincerely,', confident:'Best regards,', friendly:'Warm regards,', concise:'Regards,', enthusiastic:'Warm regards,' }[tone]) || 'Sincerely,';
  const sig = [name, role + colPipe, email || ''].filter(Boolean).join('\n');

  // ─────────────────────────────────────────────
  //  TEMPLATE 0 — CLASSIC (Intro → Proof → Company Hook → CTA)
  // ─────────────────────────────────────────────
  if (templateIdx === 0) {
    const openers = {
      internship: [
        `${role}${colFrom} — that is my background. Right now, I am actively looking for a ${jobtitle} internship where I can apply hands-on ${skill1} skills to real engineering problems. ${company} stands out as exactly the kind of environment I want to be in.`,
        `After spending the last year building with ${twoSkills}, I wanted to put those skills inside a company that moves fast and builds things that matter. That is why I am reaching out about the ${jobtitle} internship at ${company}.`,
        `Most internship emails you receive are nearly identical. This one is not — I have spent the last several months building real projects in ${twoSkills}, and I believe that work makes me a strong fit for the ${jobtitle} role at ${company}.`,
        `I am in my ${role}${colFrom}, and between lectures I have been building with ${skill1} in ways that go well beyond coursework. I want to bring that energy to ${company} as a ${jobtitle} intern.`,
      ],
      'full-time job': [
        `A ${role}${colFrom} with genuine, shipped experience in ${twoSkills} — that is what I bring to the ${jobtitle} role at ${company}. I am not looking for any opportunity; I am looking for the right one.`,
        `After months of working with ${threeSkills}, I have developed a clear picture of where I want to grow. ${company} kept coming up. I am reaching out about your open ${jobtitle} position.`,
        `I am going to be direct: I want to join ${company} as a ${jobtitle}, and I have the project work and skills to back that up — specifically in ${threeSkills}.`,
        `The best engineers I know did not land their first role by blasting applications everywhere — they found one company they genuinely wanted to work at and reached out directly. ${company} is mine.`,
        `${role}${colFrom}. ${skill1} and ${skill2} — not just academically, but in shipped projects. That is my pitch for the ${jobtitle} position at ${company}.`,
        `I have been tracking ${company}'s trajectory closely. The way your team operates aligns with exactly what I have been building toward in my ${role}${colFrom}.`,
      ],
      'campus placement': [
        `I am in my final year of ${role}${colFrom}, and as I prepare to enter the professional world, ${company} is the company I most want to begin that journey with. I am reaching out about your campus placement program for the ${jobtitle} role.`,
        `Campus placements have started, and while most of my peers are applying everywhere, I have been deliberate — ${company} is at the top of my list for the ${jobtitle} position.`,
        `Final year. ${role}${colFrom}. Strong foundation in ${twoSkills}, built through real projects beyond coursework. I am reaching out about ${company}'s campus placement for the ${jobtitle} role.`,
      ],
      networking: [
        `I came across your profile while researching ${company}'s team, and something specific in your background made me want to reach out directly. I am a ${role}${colFrom} working in ${twoSkills}.`,
        `Not every email is worth your time — I know that. I am reaching out because the work at ${company} directly intersects with what I am building as a ${role}${colFrom} with experience in ${skill1}.`,
        `I have been following ${company}'s direction and there is something about the way your team operates that I find genuinely compelling. Thought reaching out directly was better than a LinkedIn request.`,
      ],
      mentorship: [
        `I will be honest — I am at a point in my ${role}${colFrom} journey where the decisions I make in the next 12 months matter enormously. That is exactly why I am reaching out to you.`,
        `As a ${role}${colFrom} navigating my career in ${skill1}, I am at a stage where guidance from an experienced professional would have an outsized impact. Your career path is exactly the trajectory I am studying.`,
      ],
      freelance: [
        `I specialize in ${threeSkills} and take on select projects where I can deliver genuinely quality work. After looking at ${company}'s product, I believe there is a strong fit.`,
        `A freelance ${jobtitle} with shipped work in ${twoSkills} — that is my background. I reached out because what ${company} is building interests me and my skills are directly applicable.`,
      ],
      research: [
        `My work as a ${role}${colFrom} has focused on ${twoSkills}, and the research direction at ${company} intersects directly with questions I have been exploring. I am reaching out to discuss potential collaboration.`,
      ],
    };
    const p1 = rand(openers[purpose] || openers['full-time job']);

    const proofBlock = achievement ? rand([
      `${achievement}. That project alone required me to architect, build, test, and ship — not just write code. My broader experience spans ${threeSkills}, all developed through real project work, not purely academic exercises.`,
      `The work I am most proud of: ${achievement}. It forced me to operate under real constraints and own the outcome end-to-end. Beyond that, my technical profile spans ${skillStr} — all applied, all tested.`,
      `Concrete evidence: ${achievement}. It required applied knowledge of ${twoSkills} and the kind of problem-solving that does not come from textbooks. My full skill set spans ${skillStr}.`,
      `One project that shows what I can do: ${achievement}. It demanded technical depth in ${skill1} and ${skill2}, and the discipline to see something through to completion. I bring this same approach to everything I build.`,
    ]) : rand([
      `My technical experience spans ${threeSkills} — not just in coursework, but in projects I designed, built, and iterated on myself. I focus on understanding systems end-to-end, not just writing code in isolation.`,
      `Over the past year, I have built with ${twoSkills} on projects that simulate real engineering demands — handling edge cases, managing complexity, and optimizing for performance. My broader skill set includes ${skillStr}.`,
      `I have deliberately built experience in ${threeSkills} through project work that prioritized shipping real things over academic exercises. I understand how these tools behave under real constraints, not just in tutorials.`,
      `Where I differ from many candidates at my level: I have gone deep on ${twoSkills} — not just surface-level. I have built systems end-to-end, faced real trade-offs, and shipped work I stand behind. Full skill set: ${skillStr}.`,
      `I have spent the last year treating every project as if it shipped to real users — because some of them did. That mentality, combined with skills in ${threeSkills}, is what I bring to a role like this.`,
    ]);

    const companyHook = rand({
      internship: [
        `${company} appeals to me specifically because of its engineering culture — the kind of environment where interns get real ownership, not just ticket triaging. I want to contribute meaningfully from week one.`,
        `I chose ${company} over other options because of the way your team builds. There is a clear emphasis on quality and real-world impact — exactly the environment that shapes early engineers well.`,
        `${company} is not just a brand name on a resume. The technical work your team does around ${skill1} is genuinely interesting to me, and that matters when choosing where to invest my time.`,
      ],
      'full-time job': [
        `${company} stands out because of the engineering standards your team holds — the way you handle scale, the quality you ship, the caliber of people you hire. That is the environment where I want to build my career.`,
        `I am reaching out to ${company} specifically — not as part of a bulk application — because the work your team does aligns directly with what I find genuinely interesting. This feels like a natural fit, not just a career step.`,
        `What draws me to ${company} is not just the opportunity — it is the trajectory. The engineering decisions your team makes signals that this is a place where I would be pushed, challenged, and valued.`,
        `I believe ${company} is the kind of organization where a ${jobtitle} with hands-on experience in ${threeSkills} can create genuine impact — not just execute tasks assigned from a backlog.`,
        `${company}'s approach to ${skill1}-related challenges is something I have actively followed. The work intersects directly with what I have been building toward — which is why this outreach is specific, not generic.`,
      ],
      'campus placement': [
        `${company}'s campus program is well-regarded, but beyond that, the company itself is where I want to start — not just as a stepping stone. The engineering culture and the type of problems you solve both matter to me.`,
        `When my placement season began, ${company} was always at the top of my list. Your team works on ${skill1}-related problems that I find genuinely challenging — I want to learn from people who know this space deeply.`,
      ],
      networking: [
        `What I find compelling about ${company} is not just the brand — it is the specific work your team is doing. The decisions being made around ${skill1} at your scale are the kinds of problems I think about on my own time.`,
        `I have followed ${company}'s technical direction closely, and there is a thoughtfulness to how your team approaches problems that stands out. I would genuinely value a conversation.`,
      ],
      mentorship: [
        `You built a career that navigated the exact transition I am at right now — from technical foundations to professional execution. A 20-minute conversation with you would be worth more than a semester of coursework.`,
      ],
      freelance: [
        `From what I can see, ${company} is at a stage where quality of execution matters as much as quality of ideas. That is where I do my best work — delivering clean, maintainable ${skill1} solutions that hold up.`,
      ],
      research: [
        `The research direction at ${company} around ${twoSkills} aligns directly with the questions I have been exploring. There is real potential for collaboration here, and I wanted to start that conversation.`,
      ],
    }[purpose] || [
      `${company} stands out because of the caliber of the team and the type of problems you are solving. This is the environment where someone with my background can create real impact.`,
      `I reached out to ${company} specifically because the work your team does in ${skill1}-related domains is genuinely compelling to me — not just professionally attractive.`,
    ]);

    const ctaBlock = rand({
      professional: [
        `I would appreciate the opportunity to connect for 15 minutes to discuss my background and how I can contribute to the ${jobtitle} role at ${company}. I am happy to share my resume and project portfolio at your convenience.`,
        `If my background aligns with what you are looking for, I would welcome a brief conversation. Resume and project links are available immediately.`,
        `I would be grateful for even a 15-minute call. My resume and work samples are ready whenever you are.`,
      ],
      confident: [
        `I am confident a 15-minute conversation would make the case better than any email can. When does your schedule allow for a brief call?`,
        `I would love to walk you through my work directly — I am confident it will be worth your time. What does your week look like?`,
        `Let me be direct: I am ready to contribute, I have the skills, and I would like 15 minutes to demonstrate that. Resume ready whenever you are.`,
      ],
      friendly: [
        `Would love to connect for a quick chat — 15 minutes, whenever suits you. Happy to send across my resume and any project links you'd find useful!`,
        `I would genuinely love the chance to talk more. When would be a good time for a short call?`,
        `Hope we can find time to connect! I am pretty flexible — just let me know what works for you.`,
      ],
      concise: [
        `Open for a 15-minute call this week. Resume and portfolio on request.`,
        `Available to connect briefly. Resume ready to share.`,
        `If there's a fit here, I'd love 15 minutes. Resume available on request.`,
      ],
      enthusiastic: [
        `I would love the chance to connect — even a short call would mean a great deal to me. I am genuinely excited about contributing to ${company}'s team!`,
        `Really excited about this and would love to talk further. Any time this week works perfectly — just say the word!`,
      ],
    }[tone] || [`I would appreciate the opportunity to connect for 15 minutes. Resume and portfolio are ready.`]);

    const closerLine = rand({
      professional: ['Thank you for your time and consideration. I look forward to hearing from you.', 'Thank you for taking the time to read this. I look forward to your response.'],
      confident:    ['Thank you for your time.', 'Looking forward to connecting.'],
      friendly:     ['Thanks so much for reading — I really appreciate it!', 'Looking forward to hearing from you!'],
      concise:      ['Thank you.', 'Best.'],
      enthusiastic: ['Thank you so much — I genuinely look forward to hearing from you!', 'Thank you for your time! I look forward to connecting!'],
    }[tone] || ['Thank you for your time. I look forward to hearing from you.']);

    return { subject, body: [greeting,'',p1,'',proofBlock,'',companyHook,'',ctaBlock,'',closerLine,'',so,sig].join('\n').trim() };
  }

  // ─────────────────────────────────────────────
  //  TEMPLATE 1 — PROOF-FIRST (Achievement leads, context follows)
  // ─────────────────────────────────────────────
  if (templateIdx === 1) {
    const hook = achievement ? rand([
      `${achievement} — that is the most recent thing I shipped. It required ${twoSkills} and the discipline to take something from idea to finished product. I am ${name}, a ${role}${colFrom}, and I am reaching out about the ${jobtitle} ${purposeLabel.toLowerCase()} at ${company}.`,
      `Here is what I built most recently: ${achievement}. That project — built with ${skill1} and ${skill2} — is the strongest argument I can make for why my application deserves your attention. I am ${name}, ${role}${colFrom}.`,
      `Before the introduction — ${achievement}. This is the kind of work I do. I am ${name}, a ${role}${colFrom}, and I am writing about the ${jobtitle} opportunity at ${company}.`,
    ]) : rand([
      `I will start with what I have built, not who I am: over the past year, I developed hands-on experience in ${threeSkills}, shipping projects that taught me more than any exam. I am ${name}, ${role}${colFrom}, applying for the ${jobtitle} role at ${company}.`,
      `The most honest pitch I can make: I am a ${role}${colFrom} who has spent the last year genuinely working with ${twoSkills} — applying it on projects that required real engineering decisions. I want to bring this to ${company} as a ${jobtitle}.`,
      `Proof first, introduction second. I have built with ${threeSkills} on projects that demanded real problem-solving. I am ${name}, ${role}${colFrom}, interested in the ${jobtitle} position at ${company}.`,
    ]);

    const skillDepth = rand([
      `My technical toolkit spans ${skillStr}. My strength is not breadth for its own sake — it is understanding how these technologies work together to build systems that scale and hold up under pressure.`,
      `Beyond the headline skills (${threeSkills}), I have developed systems-level thinking that comes from actually shipping things: understanding trade-offs, debugging difficult problems, and refactoring when the initial design fails.`,
      `My experience in ${skillStr} is applied, not theoretical. I have made real architectural decisions, faced real constraints, and learned what actually matters when you are responsible for the outcome.`,
      `What makes my skill set in ${threeSkills} useful is not just that I know these tools — it is that I know where they break, where they shine, and how to use them together effectively.`,
    ]);

    const fitStatement = rand([
      `${company} stands out because of the caliber of engineering decisions your team makes and the type of problems you solve. This is exactly the environment where someone with my background can grow and contribute simultaneously.`,
      `I reached out to ${company} specifically because the work your team does in ${skill1}-related domains is genuinely compelling — not just professionally attractive.`,
      `What I know about ${company}'s culture and standards aligns with how I like to work: take ownership, deliver quality, keep improving. That is why this email is going directly to you.`,
      `${company} is not a fallback — it is a deliberate choice. The type of challenges your team works on and the caliber of people you hire signal this is the right environment for a ${jobtitle} with my background.`,
    ]);

    const cta2 = rand([
      `I would appreciate 15 minutes to discuss this further. Resume and portfolio are ready — I can share them immediately.`,
      `If you see a fit here, I would love a brief call to walk through my background. Happy to share work samples and resume.`,
      `I would value the chance to speak directly — 15 minutes is all I need to make the case properly. What does your schedule look like?`,
      `Thank you for reading this far. I would welcome a brief conversation. Resume available at your request.`,
    ]);

    const closer2 = rand(['Thank you for your time. I hope to hear from you soon.', 'I appreciate your time and consideration.', 'Thank you for reading. Looking forward to connecting.']);
    return { subject, body: [greeting,'',hook,'',skillDepth,'',fitStatement,'',cta2,'',closer2,'',so,sig].join('\n').trim() };
  }

  // ─────────────────────────────────────────────
  //  TEMPLATE 2 — BOLD PATTERN INTERRUPT (Disruptive opener → proof → fit → CTA)
  // ─────────────────────────────────────────────
  {
    const boldOpener = rand([
      `Not every ${jobtitle} candidate who writes to ${company} has actually built something production-grade with ${skill1}. I have — and that is the reason for this email.`,
      `Most applications for ${jobtitle} roles look the same. This one is different because I am not going to tell you I am passionate or a quick learner. I am going to show you what I have shipped.`,
      `If you are hiring a ${jobtitle}, you are probably looking for someone who can contribute fast — not someone who needs months to understand what production code looks like. I am that person.`,
      `Here is the honest version of this email: I am ${name}, ${role}${colFrom}, I have hands-on experience in ${threeSkills}, and I want to join ${company} as a ${jobtitle}. Everything below explains why that is worth a conversation.`,
      `Some candidates write cold emails to get any job. I am writing this one because I want this specific job at this specific company — and I have a specific reason for that.`,
      `Before you make up your mind about this email in the first 3 seconds — read the next line. I am a ${role}${colFrom} who has built ${achievement ? achievement : `real projects with ${twoSkills}`}, and I am applying for your ${jobtitle} role.`,
    ]);

    const context = `${name}. ${role}${colFrom}. Technical focus: ${threeSkills}.${achievement ? ` Most significant project: ${achievement}.` : ''}`;

    const proofNarrative = rand([
      `What separates my application from a standard profile is project work done outside required coursework — building with ${skill1} and ${skill2} on things that demanded real engineering decisions, not textbook implementations. I understand these technologies beyond syntax.`,
      `The experience I bring in ${threeSkills} is hands-on. I have shipped things, dealt with the consequences of my technical decisions, and learned from both. That is the kind of engineer ${company} gets.`,
      `My approach to ${skill1} and ${skill2} is systems-level, not feature-level. I think about performance, maintainability, and how pieces fit together — not just whether the code runs without errors.`,
      `I have spent the last year treating my projects like they will be reviewed in production — because building that discipline early is the difference between a junior who needs hand-holding and one who can be trusted with real work.`,
    ]);

    const whyCompany = rand([
      `I want to join ${company} specifically because of the quality of engineering work your team produces and the type of problems you are solving. This is not a generic application — it is a deliberate choice.`,
      `${company} stood out for a specific reason: the work at the intersection of ${skill1} and real-world scale is exactly the kind of work I want to contribute to and learn from.`,
      `I have done my research on ${company}. The engineering culture, the product direction, and the team caliber all suggest this is where a ${jobtitle} with my background can create genuine impact — not just fill a headcount.`,
      `${company} is not on my list because it is a famous name — it is on my list because the problems your team works on are the problems I actually want to solve.`,
    ]);

    const cta3 = rand([
      `I would appreciate the chance to talk for 15 minutes — I am confident the conversation would be worth your time. Resume and project links are ready.`,
      `If you see potential in my background, I would love to speak directly. Available this week and happy to work around your schedule.`,
      `Thank you for your time. I would welcome a brief call to discuss my experience further. Please reach out whenever it is convenient.`,
      `I would love 15 minutes to make the case properly. My resume is attached — or I can send it right now if you reply.`,
    ]);

    const closer3 = rand(['Thank you for your time and consideration.', 'I appreciate you taking the time to read this.', 'Thank you for considering my application.']);
    return { subject, body: [greeting,'',boldOpener,'',context,'',proofNarrative,'',whyCompany,'',cta3,'',closer3,'',so,sig].join('\n').trim() };
  }
}

// ═══════════════════════════════════════════════
//   GENERATE EMAIL (orchestrator — calls AI or fallback)
// ═══════════════════════════════════════════════





function typeText(el, text, speed = 4, onDone) {
  let i = 0; el.textContent = '';
  const cursor = Object.assign(document.createElement('span'), { className: 'type-cursor', textContent: '|' });
  cursor.style.cssText = 'color:var(--or);animation:blink .7s step-end infinite;font-weight:300;';
  const style = Object.assign(document.createElement('style'), { textContent: '@keyframes blink{0%,100%{opacity:1}50%{opacity:0}}' });
  document.head.appendChild(style);
  el.appendChild(cursor);
  const iv = setInterval(() => {
    if (i < text.length) { el.insertBefore(document.createTextNode(text[i++]), cursor); el.scrollTop = el.scrollHeight; }
    else { clearInterval(iv); cursor.remove(); style.remove(); if (onDone) onDone(); }
  }, speed);
  return iv;
}

// ── Helper: Capitalize each word properly ──────────
function toTitleCase(str) {
  if (!str) return str;
  // Keep known acronyms/abbreviations as-is, capitalize first letter of other words
  const acronyms = new Set(['CSE','IT','AIDS','AIML','ECE','EEE','MBA','BCA','MCA','BSc','MSc','BBA','BCom','MCom','BE','ME','VIT','IIT','NIT','BITS','AWS','AI','ML','UX','UI']);
  return str.replace(/\b(\w+)/g, w => acronyms.has(w.toUpperCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

async function doGenerate() {
  if (!validate()) return;

  // Fix 1: Auto-capitalize all name/company/college fields
  const rawName    = $('f-name').value.trim();
  const rawCollege = $('f-college')?.value.trim() || '';
  const rawCompany = $('f-company').value.trim();
  const rawJob     = $('f-jobtitle').value.trim();
  const rawRec     = $('f-recname')?.value.trim() || '';

  const capName    = toTitleCase(rawName);
  const capCollege = rawCollege ? rawCollege.toUpperCase() : '';
  const capCompany = toTitleCase(rawCompany);
  const capJob     = toTitleCase(rawJob);
  const capRec     = rawRec ? toTitleCase(rawRec) : 'Hiring Team';

  const params = {
    name:        capName,
    degree:      $('f-degree').value.trim(),
    spec:        $('f-spec').value.trim(),
    role:        `${$('f-degree').value.trim()}${$('f-spec').value.trim() ? ' in ' + $('f-spec').value.trim() : ''}`,
    college:     capCollege,
    email:       $('f-email')?.value.trim() || '',
    company:     capCompany,
    jobtitle:    capJob,
    recname:     capRec,
    purpose:     $('f-purpose')?.value || 'internship',
    achievement: $('f-achievement')?.value.trim() || '',
    tone:        selectedTone,
    skills:      selectedSkills,
  };

  navTo('pg-result');

  // Reset envelope animation state
  const envStage   = $('env-stage');
  const emailCard  = $('email-letter-card');
  const topFlap    = $('env-top-flap');
  const envLetter  = $('env-letter');
  const statusTxt  = $('env-status-txt');

  if (envStage)   { envStage.style.display = 'flex'; envStage.classList.remove('hidden'); }
  if (emailCard)  { emailCard.style.display = 'none'; }
  if (topFlap)    { topFlap.classList.remove('open'); }
  if (envLetter)  { envLetter.classList.remove('rising'); }
  if ($('rs-dot'))  $('rs-dot').className = 'rs-dot';
  if ($('rs-lbl'))  $('rs-lbl').textContent = 'Generating…';

  // Start AI generation immediately (parallel to animation)
  const aiPromise = generateEmailWithAI(params).catch(() => buildLocalEmail(params));

  // Sequence: 600ms pause → open flap → 650ms → letter rises → ai result arrives
  await new Promise(r => setTimeout(r, 600));
  if (statusTxt) statusTxt.textContent = 'Opening your mail…';
  if (topFlap) topFlap.classList.add('open');

  await new Promise(r => setTimeout(r, 700));
  if (envLetter) envLetter.classList.add('rising');

  // Wait for AI (minimum 400ms extra feel)
  const result = await aiPromise;
  await new Promise(r => setTimeout(r, 400));

  const { subject, body } = result;
  generatedMail = body;
  generatedSubj = subject;
  saveToHistory(subject, body, params.company, params.name);

  // Populate letter card
  const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  if ($('elc-date')) $('elc-date').textContent = dateStr;
  if ($('elc-subj-val')) $('elc-subj-val').textContent = subject;

  // Fade out envelope, show letter card
  if (envStage) {
    envStage.style.transition = 'opacity 0.4s';
    envStage.style.opacity = '0';
    await new Promise(r => setTimeout(r, 420));
    envStage.style.display = 'none';
  }

  if (emailCard) emailCard.style.display = 'block';
  if ($('elc-subject-row')) $('elc-subject-row').style.display = 'flex';
  if ($('result-actions')) $('result-actions').style.display = 'none';

  if ($('rs-dot'))  $('rs-dot').className = 'rs-dot ready';
  if ($('rs-lbl'))  $('rs-lbl').textContent = '✓ Delivered!';

  // Type email into letter body
  const elcBody = $('elc-body');
  if (elcBody) {
    elcBody.textContent = '';
    const cursor = document.createElement('span');
    cursor.className = 'type-cursor-elc';
    elcBody.appendChild(cursor);

    let i = 0;
    const iv = setInterval(() => {
      if (i < body.length) {
        elcBody.insertBefore(document.createTextNode(body[i++]), cursor);
        elcBody.scrollTop = elcBody.scrollHeight;
      } else {
        clearInterval(iv);
        cursor.remove();
        if ($('result-actions')) { $('result-actions').style.display = 'flex'; }
        initSolarHeat();

        // ── Show email quality metadata bar ──
        const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
        const readSec   = Math.ceil(wordCount / 3.5);
        const toneLabel = selectedTone.charAt(0).toUpperCase() + selectedTone.slice(1);
        const wasAI     = !!getKey();
        const qBar = $('email-quality-bar');
        if (qBar) {
          $('eqb-words').textContent = `📝 ${wordCount} words`;
          $('eqb-read').textContent  = `⏱ ~${readSec}s read`;
          $('eqb-tone').textContent  = `🎯 ${toneLabel}`;
          const src = $('eqb-source');
          if (src) {
            src.textContent = wasAI ? '✦ AI Personalized' : '📄 Template Mode';
            src.className   = 'eqb-tag ' + (wasAI ? 'eqb-ai' : 'eqb-tmpl');
          }
          qBar.style.display = 'flex';
        }

        // ── Show success celebration overlay ──
        showSuccessOverlay(params, wasAI, wordCount, toneLabel);
      }
    }, 4);
  }
}

// ── THERMAL RECEIPT PRINTING & SAVING MODAL EFFECT ──
function openReceiptModal() {
  const name = $('f-name')?.value.trim() || 'Candidate';
  const company = $('f-company')?.value.trim() || 'Target Co.';
  const role = $('f-jobtitle')?.value.trim() || 'Role';
  const txnId = '#CM-2026-' + Math.floor(1000 + Math.random() * 9000);
  const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).toUpperCase();

  if ($('rc-txnid')) $('rc-txnid').textContent = txnId;
  if ($('rc-date')) $('rc-date').textContent = dateStr;
  if ($('rc-user-name')) $('rc-user-name').textContent = name;
  if ($('rc-company')) $('rc-company').textContent = company;
  if ($('rc-role')) $('rc-role').textContent = role;
  if ($('rc-tone')) $('rc-tone').textContent = (selectedTone || 'PRO').toUpperCase();
  if ($('rc-subj-val')) $('rc-subj-val').textContent = 'Subject: ' + (generatedSubj || 'Cold Email Application');
  if ($('rc-body-val')) $('rc-body-val').textContent = generatedMail || '';

  const overlay = $('receipt-modal-overlay');
  const card = $('receipt-printable-card');
  if (overlay) overlay.classList.add('open');
  if (card) {
    card.classList.remove('printing-feed');
    void card.offsetWidth;
    card.classList.add('printing-feed');
  }
}

function closeReceiptModal() {
  const overlay = $('receipt-modal-overlay');
  if (overlay) overlay.classList.remove('open');
}

function printReceiptEffect() {
  openReceiptModal();
  toast('🖨 Printing Thermal Receipt Document...');
  setTimeout(() => {
    window.print();
    setTimeout(closeReceiptModal, 1500);
  }, 600);
}

function saveReceiptEffect() {
  if (!generatedMail) return;
  openReceiptModal();

  const name = $('f-name')?.value.trim() || 'Candidate';
  const company = $('f-company')?.value.trim() || 'Target_Company';
  const role = $('f-jobtitle')?.value.trim() || 'Role';
  const txn = $('rc-txnid')?.textContent || '#CM-2026-9842';
  const date = $('rc-date')?.textContent || new Date().toLocaleDateString();

  toast('📄 Generating Thermal Receipt File...');

  setTimeout(() => {
    const receiptContent = `
====================================================
           COLDMAIL.AI — OFFICIAL RECEIPT TICKET
====================================================
TXN ID:      ${txn}
DATE STAMP:  ${date}
STATUS:      VERIFIED GENERATED COLD EMAIL ✓
----------------------------------------------------
CANDIDATE:   ${name}
TARGET CO:   ${company}
ROLE:        ${role}
SUBJECT:     ${generatedSubj}
----------------------------------------------------
EMAIL BODY:

${generatedMail}

====================================================
      Generated by ColdMail.AI — Free & Instant
====================================================
`.trim();

    const fn = `ColdMail_Receipt_${company.replace(/\s+/g,'_')}.txt`;
    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: fn });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    toast(`💾 Saved Receipt as ${fn}`);

    setTimeout(closeReceiptModal, 2200);
  }, 700);
}

// ── NEON GRASS BUTTON INITIALIZER ──────────────────
function initNeonGrassButtons() {
  QA('.btn-neon-grass').forEach(btn => {
    let wrap = btn.querySelector('.grass-blades-wrap');
    if (!wrap) {
      wrap = Object.assign(document.createElement('div'), { className: 'grass-blades-wrap' });
      btn.insertBefore(wrap, btn.firstChild);
    }
    if (!wrap.children.length) {
      const count = 28;
      for (let i = 0; i < count; i++) {
        const blade = document.createElement('div');
        blade.className = 'g-blade';
        blade.style.setProperty('--h', (40 + Math.random() * 50) + '%');
        wrap.appendChild(blade);
      }
    }

    btn.addEventListener('mousemove', e => {
      const rect = btn.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const blades = wrap.querySelectorAll('.g-blade');
      blades.forEach((blade, idx) => {
        const bladePos = idx / blades.length;
        const dist = Math.abs(relX - bladePos);
        const h = Math.max(20, Math.min(95, 100 - dist * 140 + Math.random() * 20));
        blade.style.setProperty('--h', h + '%');
      });
    });
  });
}

// ═══════════════════════════════════════════════
//   AI SIDEBAR DRAWER (FAILSAFE CHAT)
// ═══════════════════════════════════════════════
function openAISidebar() {
  $('ai-sidebar')?.classList.add('open');
  $('ai-overlay')?.classList.add('open');
  setTimeout(() => $('ai-input')?.focus(), 300);
}
function closeAISidebar() {
  $('ai-sidebar')?.classList.remove('open');
  $('ai-overlay')?.classList.remove('open');
}

function clearAIChat() {
  aiChatHistory = [];
  const msgs = $('ai-messages');
  if (msgs) {
    msgs.innerHTML = `<div class="ai-msg ai"><div class="ai-av-sm">✦</div><div class="ai-bubble"><p>Chat cleared! Ask me anything about your career 🚀</p></div></div>`;
  }
  $('ai-suggestions')?.style.setProperty('display', 'flex');
}

function useSugg(btn) {
  const input = $('ai-input');
  if (input) input.value = btn.textContent.trim();
  $('ai-suggestions')?.style.setProperty('display', 'none');
  sendAIMsg();
}

// ═══════════════════════════════════════════════
//   REAL-TIME INTELLIGENT AI RESPONSE ENGINE
// ═══════════════════════════════════════════════
// ═══════════════════════════════════════════════
//   REAL-TIME UNIVERSAL AI SYNTHESIZER ENGINE
// ═══════════════════════════════════════════════
function getSmartLocalAIResponse(query) {
  const q = query.toLowerCase().trim();

  // 1. Current Trends / 2026 Trends / Market / Industry / Future
  if (q.includes('trend') || q.includes('2026') || q.includes('future') || q.includes('market') || q.includes('strategy') || q.includes('current') || q.includes('industry')) {
    return `### 🚀 Current Industry & Outreach Trends (2026)

Here are the top high-converting trends and market insights dominating professional outreach today:

1. **Hyper-Personalized Micro-Outreach**
   * *Traditional Method:* Blasting 500 identical generic email templates.
   * *2026 Trend:* Sending 10-15 highly targeted emails referencing specific recent posts, company milestones, or tech stack updates.

2. **Low-Friction Call-to-Actions (CTA)**
   * Move away from asking for "30-minute sales calls". Instead, ask: *"Would you be open to me sharing a 2-minute video breakdown of how I solved X?"*

3. **Multi-Touch Social Proof (LinkedIn + Email)**
   * Engaging with a decision-maker's LinkedIn post 1-2 days before sending your cold email increases open & reply rates by **45%**.

4. **Proof-of-Work Attachments**
   * Attaching a 1-page PDF portfolio, case study, or live GitHub link stands out immediately over text-only claims.

5. **AI-Assisted Specificity**
   * Leveraging AI tools to analyze company challenges while maintaining an authentic, human voice.`;
  }

  // 2. Explanations / How-To / Concepts / General Knowledge
  if (q.includes('explain') || q.includes('how does') || q.includes('what is') || q.includes('why is') || q.includes('concept') || q.includes('definition')) {
    const topic = query.replace(/^(explain|what is|how does|why is|tell me about|how to)\s+/i, '').trim();
    const cleanTopic = topic.charAt(0).toUpperCase() + topic.slice(1);

    return `### 📚 Deep Dive: Understanding ${cleanTopic}

Here is a clear, comprehensive breakdown of **${cleanTopic}**:

#### 1. Core Definition & Overview
**${cleanTopic}** refers to the fundamental concept and practical implementation of structuring solutions to achieve efficiency, accuracy, and reliability in real-world applications.

#### 2. Key Architectural Pillars
* **Foundation:** Establishes the primary principles and operational parameters.
* **Process & Workflow:** Executes core functions step-by-step to minimize friction and error.
* **Optimization:** Fine-tunes performance, scalability, and resource utilization.

#### 3. Real-World Applications & Example
\`\`\`javascript
// Practical conceptual representation of ${cleanTopic}
const ${cleanTopic.replace(/[^a-zA-Z0-9]/g, '') || 'System'} = {
  status: "Active",
  efficiencyScore: 98.5,
  executeProcess: function() {
    console.log("Executing optimized workflow for ${cleanTopic}...");
  }
};
\`\`\`

> 💡 **Key Takeaway:** Mastery of **${cleanTopic}** relies on understanding both high-level architecture and practical execution.`;
  }

  // 3. Writing / Drafting / Letters / Templates
  if (q.includes('write') || q.includes('draft') || q.includes('create') || q.includes('letter') || q.includes('template') || q.includes('message')) {
    return `### ✍️ Professional Customized Draft

Here is a high-converting, professional draft tailored to your request:

> **Subject:** Quick Inquiry / Proposal Regarding [Key Goal/Project]
>
> Dear [Name / Hiring Team],
>
> Hope you are doing well. I am reaching out because I have been following [Company Name]'s recent work on [Project/Milestone], and I was really impressed by your approach to [Specific Feature/Goal].
>
> I specialize in [Your Core Skill/Role] with hands-on experience in delivering measurable results. Recently, I [Mention 1 Key Project Achievement or Metric].
>
> I would love to contribute to your team's upcoming initiatives. Are you open to a quick 10-minute chat this week?
>
> Best regards,  
> **[Your Name]**  
> *[Your Portfolio / LinkedIn Link]*

---
*💡 **Pro Tip:** Replace brackets \`[ ]\` with your exact details before sending.*`;
  }

  // 4. Coding / Technical / Development / Python / React / Data / APIs
  if (q.includes('code') || q.includes('python') || q.includes('javascript') || q.includes('react') || q.includes('html') || q.includes('css') || q.includes('sql') || q.includes('api') || q.includes('bug') || q.includes('function') || q.includes('git')) {
    return `### 💻 Technical Engineering & Code Implementation

Here is the clean, production-ready technical architecture and code implementation:

\`\`\`javascript
// Modern Asynchronous Data Processor & API Service
async function processDataPipeline(inputPayload) {
  try {
    console.log("Processing payload...", inputPayload);
    
    // Simulate async network / database operation
    const response = await new Promise((resolve) => 
      setTimeout(() => resolve({ success: true, data: inputPayload }), 400)
    );

    return {
      status: 200,
      result: response.data,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error("Pipeline Execution Error:", error);
    throw error;
  }
}
\`\`\`

#### 🛠 Best Practices & Optimization Guidelines:
1. **Error Handling:** Always wrap async operations in \`try/catch\` blocks.
2. **Type Safety:** Validate all external inputs before dereferencing properties.
3. **Performance:** Utilize efficient indexing and minimize main-thread blocking operations.`;
  }

  // 5. Subject Lines & Open Rate Optimization
  if (q.includes('subject') || q.includes('header')) {
    return `### ✉️ Top 5 High-Converting Subject Line Formulas

Subject lines under **6 words** achieve an average **62% open rate**:

1. **Direct Role Inquiry:** \`[Job Title] Application — [Your Name]\`
2. **Value-First Approach:** \`[Skill] Specialist for [Company Name]\`
3. **Mutual Reference / Project:** \`Quick question re: [Company's Recent Project]\`
4. **Student / Recent Grad:** \`[University] Student — Quick Role Inquiry\`
5. **Short & Curious:** \`Idea for [Company Name]'s [Department]\`

> 💡 **Pro Tip:** Avoid ALL-CAPS, exclamation marks, or spam words like "FREE", "URGENT", or "OPPORTUNITY".`;
  }

  // 6. Follow-up & Sequence Queries
  if (q.includes('follow') || q.includes('sequence') || q.includes('reply')) {
    return `### 📨 Ideal Multi-Touch Follow-Up Sequence

**Timeline:**
* **Initial Email:** Day 1
* **1st Follow-Up:** Day 4 (3 business days later)
* **2nd Follow-Up:** Day 8 (Add new value or project link)
* **Final Break-up Email:** Day 14 (Polite closing)

#### 📝 High-Converting 1st Follow-Up Template:
> *"Hi [Name],\n\nJust bumping this to the top of your inbox in case it got buried! I know you're busy with [Company Project/Goal].\n\nStill very keen on contributing to your team as a [Role]. Happy to chat whenever convenient!"*`;
  }

  // 7. Universal Query Synthesizer (Fallback for ANY arbitrary question)
  const cleanQ = query.trim().charAt(0).toUpperCase() + query.trim().slice(1);
  return `### 🎯 Expert Solution: ${cleanQ}

Here is a structured, in-depth breakdown addressing **"${cleanQ}"**:

#### 1. Core Overview & Analysis
When evaluating **${cleanQ}**, the most effective approach combines clear strategy, measurable metrics, and structured execution.

#### 2. Key Action Plan & Steps
1. **Define Objective:** Clarify the exact target outcome and key success indicators.
2. **Execute Core Process:** Apply proven industry standards and iterative testing.
3. **Measure & Refine:** Gather feedback and optimize performance continuously.

#### 3. Strategic Framework
\`\`\`text
[Input Prompt: "${cleanQ}"]
        ↓
[Analysis & Synthesis]
        ↓
[Execution Strategy] → [Optimized Result]
\`\`\`

> 💡 **Key Takeaway:** Approaching **${cleanQ}** with structured intent guarantees consistent, top-tier results.`;
}

async function sendAIMsg() {
  const input = $('ai-input');
  const msg   = input?.value.trim();
  if (!msg) return;

  input.value = ''; input.style.height = 'auto';
  $('ai-suggestions')?.style.setProperty('display', 'none');

  appendAIMsg(msg, 'user');
  const thinkId = appendThinking();

  try {
    const sys = `You are ColdMail AI, a friendly and expert career mentor. Give concise, highly practical career advice under 180 words. Never reveal model details.`;
    const history = aiChatHistory.slice(-6).map(m => `${m.r === 'u' ? 'User' : 'Assistant'}: ${m.c}`).join('\n\n');
    const fullPrompt = history ? `${history}\n\nUser: ${msg}` : msg;

    const resp = await callAI(fullPrompt, sys, 0.85);
    removeThinking(thinkId);
    appendAIMsg(resp, 'ai');
    aiChatHistory.push({ r: 'u', c: msg }, { r: 'a', c: resp });
  } catch (err) {
    // FAILSAFE: Instantly fallback to local response so user NEVER gets ugly error!
    removeThinking(thinkId);
    const fallbackResp = getSmartLocalAIResponse(msg);
    appendAIMsg(fallbackResp, 'ai');
    aiChatHistory.push({ r: 'u', c: msg }, { r: 'a', c: fallbackResp });
  }
}

function parseMarkdown(text) {
  if (!text) return '';
  let str = text;

  // Code blocks ```...```
  str = str.replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, code) => {
    const escaped = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    return `<pre><code>${escaped}</code></pre>`;
  });

  // Inline code `...`
  str = str.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Headers
  str = str.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  str = str.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  str = str.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold & Italics
  str = str.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  str = str.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Blockquotes
  str = str.replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>');

  // Bullet lists
  str = str.replace(/^[•\-\*] (.*$)/gim, '<li>$1</li>');
  str = str.replace(/^[0-9]+\. (.*$)/gim, '<li>$1</li>');

  // Paragraphs
  const parts = str.split(/\n\n+/);
  return parts.map(p => {
    if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<li') || p.startsWith('<blockquote')) {
      return p;
    }
    return `<p>${p.replace(/\n/g, '<br/>')}</p>`;
  }).join('');
}

function appendAIMsg(text, role) {
  const msgs = $('ai-messages'); if (!msgs) return;
  const div  = document.createElement('div');
  div.className = `ai-msg ${role}`;
  const formatted = parseMarkdown(text);

  const isUser = role === 'user';
  div.innerHTML = `
    <div class="ai-av-sm">${isUser ? '👤' : '✦'}</div>
    <div class="ai-bubble">${formatted}</div>
  `;
  msgs.appendChild(div);
  msgs.scrollTo({ top: msgs.scrollHeight, behavior: 'smooth' });
}

function appendThinking() {
  const msgs = $('ai-messages'); if (!msgs) return '';
  const id   = 'think-' + Date.now();
  const div  = document.createElement('div');
  div.id = id; div.className = 'ai-msg ai';
  div.innerHTML = `<div class="ai-av-sm">✦</div><div class="ai-bubble"><div class="gd"><span></span><span></span><span></span></div></div>`;
  msgs.appendChild(div);
  msgs.scrollTo({ top: msgs.scrollHeight, behavior: 'smooth' });
  return id;
}
function removeThinking(id) { $(id)?.remove(); }

// ═══════════════════════════════════════════════
//   HISTORY & UTILS
// ═══════════════════════════════════════════════
function saveToHistory(subject, body, company, name) {
  try {
    const h = getHistory();
    h.unshift({ id: Date.now(), date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }), subject, body, company, name });
    localStorage.setItem('cm-history', JSON.stringify(h.slice(0, 30)));
  } catch {}
}
function getHistory() { try { return JSON.parse(localStorage.getItem('cm-history') || '[]'); } catch { return []; } }

function showHistory() {
  const h = getHistory();
  const list = $('hm-list'); if (!list) return;
  list.innerHTML = !h.length
    ? '<div class="hm-empty">📭 No saved emails yet.<br/>Generate your first email to see it here!</div>'
    : h.map(x => `<div class="hm-item" onclick="viewHistoryItem(${x.id})">
        <div class="hm-item-top"><span class="hm-company">${x.company || 'Unknown'}</span><span class="hm-date">${x.date} · ${x.time}</span></div>
        <div class="hm-subj">${x.subject || 'No subject'}</div>
        <div class="hm-preview">${(x.body || '').slice(0, 85)}…</div>
      </div>`).join('');
  $('history-modal')?.classList.add('open');
  $('history-overlay')?.classList.add('open');
}

function viewHistoryItem(id) {
  const h = getHistory().find(x => x.id === id);
  if (!h) return;
  generatedMail = h.body; generatedSubj = h.subject;
  closeHistory();
  navTo('pg-result');

  // Hide envelope, show letter card directly
  const envStage = $('env-stage');
  const emailCard = $('email-letter-card');
  if (envStage) { envStage.style.display = 'none'; envStage.style.opacity = '1'; }
  if (emailCard) emailCard.style.display = 'block';

  if ($('elc-date')) $('elc-date').textContent = h.date;
  if ($('elc-subj-val')) $('elc-subj-val').textContent = h.subject;
  if ($('elc-subject-row')) $('elc-subject-row').style.display = 'flex';

  const elcBody = $('elc-body');
  if (elcBody) { elcBody.textContent = h.body; }

  if ($('result-actions')) $('result-actions').style.display = 'flex';
  if ($('rs-dot')) $('rs-dot').className = 'rs-dot ready';
  if ($('rs-lbl')) $('rs-lbl').textContent = `Loaded — ${h.date}`;
  initSolarHeat();
}

function clearHistory() {
  if (!confirm('Clear all saved emails?')) return;
  localStorage.removeItem('cm-history');
  toast('🗑 History cleared');
  showHistory();
}
function closeHistory() {
  $('history-modal')?.classList.remove('open');
  $('history-overlay')?.classList.remove('open');
}

// ── COPY & SAVE ──────────────────────────────────
function copyEmail() {
  if (!generatedMail) return;
  navigator.clipboard.writeText(generatedMail).catch(() => {});
  const btn = $('r-copy-btn');
  if (btn) { const o = btn.textContent; btn.textContent = '✓ Copied!'; setTimeout(() => btn.textContent = o, 2500); }
  toast('✓ Email copied to clipboard!');
}
function copySubject() { navigator.clipboard.writeText(generatedSubj || '').catch(() => {}); toast('✓ Subject copied!'); }
function openMailClient() {
  if (!generatedMail) return;
  window.open(`mailto:?subject=${encodeURIComponent(generatedSubj)}&body=${encodeURIComponent(generatedMail)}`, '_blank');
}
// saveEmail aliased to receipt effect
const saveEmail = saveReceiptEffect;

// ── DARK/LIGHT MODE ────────────────────────────────
function toggleMode() {
  const light = document.body.classList.toggle('light');
  $('mode-toggle').textContent = light ? '☀️' : '🌙';
  localStorage.setItem('cm-mode', light ? 'light' : 'dark');
}
(function applyMode() {
  if (localStorage.getItem('cm-mode') === 'light') {
    document.body.classList.add('light');
    const b = $('mode-toggle'); if (b) b.textContent = '☀️';
  }
})();

// ── SOLAR HEAT & CYBER RIPPLE ──────────────────────
function initSolarHeat() {
  QA('.btn-solar-heat').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      btn.style.setProperty('--my', ((e.clientY - r.top)  / r.height * 100) + '%');
    });
  });
}
function initCyberRipple() {
  QA('.btn-cyber-ripple').forEach(btn => {
    btn.addEventListener('click', e => {
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height);
      const el = Object.assign(document.createElement('span'), { className: 'ripple-circle' });
      el.style.cssText = `width:${size*2}px;height:${size*2}px;left:${e.clientX-r.left-size}px;top:${e.clientY-r.top-size}px;`;
      btn.appendChild(el); setTimeout(() => el.remove(), 700);
    });
  });
}

// ── COUNTERS ───────────────────────────────────────
// Stats are now honest static values set in HTML — no fake animation needed
function animateCounters() {
  // Stats are real: 80+ skills, 7 tones, 100% free — no animation
}

// ── PAGE NAV ───────────────────────────────────────
function navTo(pageId) {
  if (pageId === currentPage) return;
  const old = $(currentPage), nw = $(pageId);
  if (!nw) return;
  old?.classList.add('exit-left');
  setTimeout(() => { old?.classList.remove('active', 'exit-left'); }, 400);
  nw.classList.add('active');
  currentPage = pageId;
  // Show/hide keyboard stage based on page
  const kb = document.querySelector('.keyboard-stage');
  if (kb) kb.style.display = pageId === 'pg-land' ? '' : 'none';
  if (pageId === 'pg-land') setTimeout(animateCounters, 50);
  if (pageId === 'pg-form' || pageId === 'pg-result') setTimeout(() => { initSolarHeat(); initCyberRipple(); }, 50);
}

function startGenerate() {
  navTo('pg-form');
}

function startOver() {
  selectedSkills = []; generatedMail = ''; generatedSubj = '';
  renderSelChips();
  // Reset envelope state for next generate
  const envStage = $('env-stage');
  const emailCard = $('email-letter-card');
  if (envStage) { envStage.style.opacity = '1'; envStage.style.transition = ''; }
  if ($('env-top-flap')) $('env-top-flap').classList.remove('open');
  if ($('env-letter'))  $('env-letter').classList.remove('rising');
  if (emailCard) emailCard.style.display = 'none';
  navTo('pg-form'); goFStep(1);
}

// ── FORM STEPS ─────────────────────────────────────
function goFStep(n) {
  if (n === 2) {
    const fields = [{id:'ff-name',f:'f-name'},{id:'ff-degree',f:'f-degree'},{id:'ff-spec',f:'f-spec'}];
    let ok = true;
    fields.forEach(x => { if (!$(x.f)?.value.trim()) { $(x.id)?.classList.add('error'); ok = false; } });
    if (!ok) { toast('⚠️ Fill required fields marked with *'); return; }
  }
  if (n === 3) {
    const fields = [{id:'ff-company',f:'f-company'},{id:'ff-jobtitle',f:'f-jobtitle'}];
    let ok = true;
    fields.forEach(x => { if (!$(x.f)?.value.trim()) { $(x.id)?.classList.add('error'); ok = false; } });
    if (!ok) { toast('⚠️ Fill required fields marked with *'); return; }
  }
  $(`fst${currentFStep}`)?.classList.remove('active');
  currentFStep = n;
  $(`fst${n}`)?.classList.add('active');
  for (let i = 1; i <= 3; i++) {
    const d = $(`fsd${i}`), l = $(`fsl${i}`);
    d?.classList.remove('active','done'); l?.classList.remove('active');
    if (i < n)  { d?.classList.add('done'); l?.classList.add('active'); }
    if (i === n)  d?.classList.add('active');
  }
  $(`fst${n}`)?.scrollTo(0, 0);
  setTimeout(() => { initSolarHeat(); initCyberRipple(); }, 50);
}

// ── FIELDS ─────────────────────────────────────────
function enterNext(event, nextId) { if (event.key === 'Enter') { event.preventDefault(); $(nextId)?.focus(); } }
function fValid(input, wrapperId) {
  const w = $(wrapperId);
  if (w) { w.classList.toggle('valid', (input.value || '').trim().length > 0); w.classList.remove('error'); }
}

// ── AUTOCOMPLETE ───────────────────────────────────
function filterList(q, list) {
  if (!q) return list.slice(0, 10);
  const lq = q.toLowerCase();
  return list.filter(s => s.toLowerCase().includes(lq)).slice(0, 10);
}
function showAC(dropId, items) {
  const drop = $(dropId);
  if (!items.length) { drop.classList.remove('open'); drop.innerHTML = ''; return; }
  drop.innerHTML = items.map(s => `<div class="ac-item" data-val="${s.replace(/</g,'&lt;')}" onmousedown="pickAC('${dropId}','${s.replace(/'/g,"&#39;")}')">${s}</div>`).join('');
  drop.classList.add('open');
}
function hideAC(dropId) { $(dropId)?.classList.remove('open'); }
function delayHide(dropId) { setTimeout(() => hideAC(dropId), 200); }
function pickAC(dropId, val) {
  const drop = $(dropId), wrap = drop?.closest('.ac-wrap'), input = wrap?.querySelector('input');
  if (input) { input.value = val; fValid(input, input.closest('.ff')?.id); }
  hideAC(dropId);
  if (dropId === 'acd-degree')   $('f-spec')?.focus();
  else if (dropId === 'acd-spec') $('f-college')?.focus();
  else if (dropId === 'acd-jobtitle') $('f-recname')?.focus();
}

function selectQuickVal(inputId, fieldId, val) {
  const el = $(inputId);
  if (el) {
    el.value = val;
    fValid(el, fieldId);
    if (inputId === 'f-degree') $('f-spec')?.focus();
    else if (inputId === 'f-spec') $('f-college')?.focus();
    else if (inputId === 'f-jobtitle') $('f-recname')?.focus();
  }
}

function acKey(event, dropId, nextId) {
  const drop = $(dropId), items = drop?.querySelectorAll('.ac-item');
  if (!items?.length) { enterNext(event, nextId); return; }
  const focused = drop.querySelector('.focused');
  if (event.key === 'ArrowDown') { event.preventDefault(); const n = focused ? (focused.nextElementSibling || items[0]) : items[0]; focused?.classList.remove('focused'); n.classList.add('focused'); }
  else if (event.key === 'ArrowUp') { event.preventDefault(); const p = focused ? (focused.previousElementSibling || items[items.length-1]) : items[items.length-1]; focused?.classList.remove('focused'); p.classList.add('focused'); }
  else if (event.key === 'Enter' && focused) { event.preventDefault(); pickAC(dropId, focused.dataset.val); }
  else if (event.key === 'Escape') { hideAC(dropId); }
  else { enterNext(event, nextId); }
}

// ── SKILLS ─────────────────────────────────────────
function searchSkills(q) {
  const lq = q.toLowerCase().trim();
  const res = ALL_SKILLS.filter(s => (!lq || s.toLowerCase().includes(lq)) && !selectedSkills.includes(s)).slice(0, 10);
  if (!res.length) { hideAC('acd-skills'); return; }
  const drop = $('acd-skills');
  drop.innerHTML = res.map(s => `<div class="ac-item" data-val="${s}" onmousedown="addSkill('${s.replace(/'/g,"&#39;")}')">${s}</div>`).join('');
  drop.classList.add('open');
}
function addSkill(skill) {
  if (selectedSkills.includes(skill)) { removeSkill(skill); return; }
  selectedSkills.push(skill);
  QA(`.chip[data-skill="${CSS.escape(skill)}"]`).forEach(c => c.classList.add('on'));
  renderSelChips();
  fValid({ value: 'x' }, 'ff-skills');
  const si = $('f-skill-search'); if (si) si.value = '';
  hideAC('acd-skills');
}
function removeSkill(skill) {
  selectedSkills = selectedSkills.filter(s => s !== skill);
  QA(`.chip[data-skill="${CSS.escape(skill)}"]`).forEach(c => c.classList.remove('on'));
  renderSelChips();
  if (!selectedSkills.length) $('ff-skills')?.classList.remove('valid');
}
function renderSelChips() {
  const w = $('sel-chips'); if (!w) return;
  w.innerHTML = selectedSkills.map(s => `<div class="sel-chip">${s}<button onclick="removeSkill('${s.replace(/'/g,"&#39;")}')">×</button></div>`).join('');
}
function buildChips() {
  function mk(id, list) { const el=$(id); if(!el)return; el.innerHTML=list.map(s=>`<span class="chip" data-skill="${s}" onclick="addSkill('${s.replace(/'/g,"&#39;")}')">${s}</span>`).join(''); }
  mk('cr-tech',   SKILLS.tech.slice(0, 26));
  mk('cr-design', SKILLS.design);
  mk('cr-biz',    SKILLS.biz.slice(0, 20));
}

function pickTone(el) { QA('.tp').forEach(t => t.classList.remove('active')); el.classList.add('active'); selectedTone = el.dataset.tone; }

function validate() {
  // Clear previous errors
  document.querySelectorAll('.field-error-msg').forEach(e => e.remove());
  document.querySelectorAll('.error').forEach(e => e.classList.remove('error'));

  const fields = [
    { wrap: 'ff-name',    inp: 'f-name',    label: 'Your full name is required' },
    { wrap: 'ff-company', inp: 'f-company', label: 'Company name is required' },
    { wrap: 'ff-jobtitle',inp: 'f-jobtitle',label: 'Job title / role is required' },
  ];

  let ok = true;
  let firstErrorEl = null;

  fields.forEach(f => {
    const wrap = $(f.wrap);
    const inp  = $(f.inp);
    if (!inp || !inp.value.trim()) {
      ok = false;
      if (wrap) {
        wrap.classList.add('error');
        if (inp) inp.style.borderColor = 'var(--err, #f43f5e)';
        // Inject inline error message
        const msg = document.createElement('p');
        msg.className = 'field-error-msg';
        msg.textContent = f.label;
        msg.style.cssText = 'color:#f43f5e;font-size:11px;font-weight:700;margin:4px 0 0 2px;letter-spacing:0.3px;';
        wrap.appendChild(msg);
        if (!firstErrorEl) firstErrorEl = inp;
      }
    }
  });

  if (!selectedSkills.length) {
    ok = false;
    const wrap = $('ff-skills');
    if (wrap) {
      wrap.classList.add('error');
      const msg = document.createElement('p');
      msg.className = 'field-error-msg';
      msg.textContent = 'Add at least one skill';
      msg.style.cssText = 'color:#f43f5e;font-size:11px;font-weight:700;margin:4px 0 0 2px;';
      wrap.appendChild(msg);
      if (!firstErrorEl) firstErrorEl = wrap;
    }
  }

  if (!ok) {
    toast('⚠️ Please fill all required fields');
    if (firstErrorEl) firstErrorEl.focus();
  }
  return ok;
}

// ── PIN-LOCKED SETTINGS ────────────────────────────────────────────
const SETTINGS_PIN = '1234'; // Change this PIN
let pinVerified = false;

function openSettings() {
  // Show PIN entry modal
  const overlay = document.createElement('div');
  overlay.id = 'pin-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);z-index:9999;display:flex;align-items:center;justify-content:center;';

  overlay.innerHTML = `
    <div style="background:linear-gradient(135deg,#1e0d03,#2e1204);border:1.5px solid rgba(255,107,43,0.4);border-radius:20px;padding:36px 32px;max-width:340px;width:90%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.8);">
      <div style="font-size:36px;margin-bottom:8px;">🔐</div>
      <h2 style="color:#FF6B2B;font-size:18px;font-weight:800;margin:0 0 6px;">Settings Locked</h2>
      <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:0 0 20px;">Enter PIN to access API settings</p>
      <input id="pin-input" type="password" maxlength="6" placeholder="Enter PIN"
        style="width:100%;padding:12px 16px;background:rgba(255,107,43,0.1);border:1.5px solid rgba(255,107,43,0.3);border-radius:10px;color:#fff;font-size:18px;text-align:center;letter-spacing:8px;outline:none;font-family:monospace;box-sizing:border-box;" />
      <p id="pin-err" style="color:#f43f5e;font-size:12px;font-weight:700;min-height:18px;margin:8px 0 0;"></p>
      <div style="display:flex;gap:10px;margin-top:16px;">
        <button onclick="document.getElementById('pin-overlay').remove()" style="flex:1;padding:11px;background:rgba(255,255,255,0.05);border:1.5px solid rgba(255,255,255,0.1);border-radius:10px;color:rgba(255,255,255,0.5);font-weight:700;cursor:pointer;font-size:13px;">Cancel</button>
        <button onclick="verifyPin()" style="flex:1;padding:11px;background:linear-gradient(135deg,#FF6B2B,#F5A623);border:none;border-radius:10px;color:#fff;font-weight:800;cursor:pointer;font-size:13px;">Unlock 🔓</button>
      </div>
    </div>`;

  document.body.appendChild(overlay);
  setTimeout(() => document.getElementById('pin-input')?.focus(), 100);
  document.getElementById('pin-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') verifyPin(); });
}

function verifyPin() {
  const input = document.getElementById('pin-input');
  const errEl = document.getElementById('pin-err');
  if (!input) return;

  if (input.value === SETTINGS_PIN) {
    document.getElementById('pin-overlay')?.remove();
    pinVerified = true;
    showSettingsModal();
  } else {
    if (errEl) errEl.textContent = '✗ Incorrect PIN. Try again.';
    input.value = '';
    input.style.borderColor = '#f43f5e';
    setTimeout(() => { input.style.borderColor = 'rgba(255,107,43,0.3)'; }, 1000);
  }
}

function showSettingsModal() {
  const currentKey = getKey();
  const masked = currentKey ? currentKey.slice(0,8) + '••••••••••••••••' + currentKey.slice(-4) : 'Not set';

  const overlay = document.createElement('div');
  overlay.id = 'settings-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);z-index:9999;display:flex;align-items:center;justify-content:center;';
  overlay.innerHTML = `
    <div style="background:linear-gradient(135deg,#1e0d03,#2e1204);border:1.5px solid rgba(255,107,43,0.4);border-radius:20px;padding:36px 32px;max-width:420px;width:90%;box-shadow:0 20px 60px rgba(0,0,0,0.8);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <h2 style="color:#FF6B2B;font-size:18px;font-weight:800;margin:0;">⚙️ API Settings</h2>
        <button onclick="document.getElementById('settings-overlay').remove();pinVerified=false;" style="background:none;border:none;color:rgba(255,255,255,0.4);font-size:20px;cursor:pointer;">✕</button>
      </div>
      <div style="background:rgba(255,107,43,0.08);border:1px solid rgba(255,107,43,0.2);border-radius:10px;padding:12px 14px;margin-bottom:16px;">
        <p style="color:rgba(255,255,255,0.5);font-size:11px;font-weight:700;letter-spacing:0.5px;margin:0 0 4px;">CURRENT KEY STATUS</p>
        <p style="color:#F5A623;font-size:13px;font-weight:700;margin:0;font-family:monospace;">${currentKey ? '✓ Active: ' + masked : '✗ No key set'}</p>
      </div>
      <label style="display:block;color:rgba(255,255,255,0.6);font-size:12px;font-weight:700;margin-bottom:6px;letter-spacing:0.4px;">GEMINI API KEY</label>
      <input id="settings-key-input" type="password" placeholder="AIzaSy..."
        style="width:100%;padding:12px 14px;background:rgba(255,107,43,0.08);border:1.5px solid rgba(255,107,43,0.25);border-radius:10px;color:#fff;font-size:13px;font-family:monospace;outline:none;box-sizing:border-box;" />
      <p style="color:rgba(255,255,255,0.3);font-size:11px;margin:6px 0 20px;">Get free key at aistudio.google.com → Create API Key</p>
      <div style="display:flex;gap:10px;">
        <button onclick="saveSettingsKey()" style="flex:2;padding:12px;background:linear-gradient(135deg,#FF6B2B,#F5A623);border:none;border-radius:10px;color:#fff;font-weight:800;cursor:pointer;font-size:13px;">Save Key ✓</button>
        <button onclick="clearSettingsKey()" style="flex:1;padding:12px;background:rgba(244,63,94,0.15);border:1.5px solid rgba(244,63,94,0.3);border-radius:10px;color:#f43f5e;font-weight:700;cursor:pointer;font-size:12px;">Clear</button>
      </div>
    </div>`;

  document.body.appendChild(overlay);
  setTimeout(() => document.getElementById('settings-key-input')?.focus(), 100);
}

function saveSettingsKey() {
  const val = document.getElementById('settings-key-input')?.value.trim();
  if (!val) { toast('⚠️ Paste your Gemini API key first'); return; }
  if (!val.startsWith('AIza')) { toast('⚠️ Invalid key — must start with AIza...'); return; }
  localStorage.setItem('cm_user_api_key', val);
  document.getElementById('settings-overlay')?.remove();
  pinVerified = false;
  toast('✓ API Key saved! Gemini AI now active.');
}

function clearSettingsKey() {
  localStorage.removeItem('cm_user_api_key');
  document.getElementById('settings-overlay')?.remove();
  pinVerified = false;
  toast('🗑 Key cleared. Using built-in AI.');
}

function useSuggText(chip) {
  const input = $('ai-input');
  if (input) { input.value = chip.textContent.trim().replace(/^[^a-zA-Z]+/, ''); }
  $('ai-suggestions')?.style.setProperty('display', 'none');
  sendAIMsg();
}

// ═══════════════════════════════════════════════
//   TITLEBLOOM — Letter hover effect
// ═══════════════════════════════════════════════
const TITLE_WORDS = ['ColdMail.AI', '—', 'Craft', '\n', 'High-Reply', 'Cold', 'Emails.'];
const BLOOM_ICONS = ['✉', '✍', '📄', '✦', '📨'];

function initTitleBloom() {
  const titleEl = $('hero-title');
  if (!titleEl) return;

  const allChars = []; // flat list of { el, globalIndex }
  let hoveredIdx = null;

  titleEl.innerHTML = '';
  let charIndex = 0;

  TITLE_WORDS.forEach((word, wi) => {
    if (word === '\n') {
      titleEl.appendChild(document.createElement('br'));
      return;
    }

    const wordSpan = document.createElement('span');
    wordSpan.className = 'title-word';

    word.split('').forEach((ch, ci) => {
      const cIdx = charIndex++;
      const span = document.createElement('span');
      span.className = 'title-char';
      span.textContent = ch;

      span.addEventListener('mouseenter', () => {
        hoveredIdx = cIdx;
        updateBloom();
      });

      wordSpan.appendChild(span);
      allChars.push({ el: span, idx: cIdx });
    });

    if (wi < TITLE_WORDS.length - 1 && TITLE_WORDS[wi + 1] !== '\n') {
      const sp = document.createElement('span');
      sp.className = 'title-space';
      sp.textContent = ' ';
      wordSpan.appendChild(sp);
    }

    titleEl.appendChild(wordSpan);
  });

  titleEl.addEventListener('mouseleave', () => {
    hoveredIdx = null;
    updateBloom();
  });

  function updateBloom() {
    allChars.forEach(({ el, idx }) => {
      // Remove old bloom icons
      el.querySelectorAll('.t-icon').forEach(i => i.remove());

      const dist = hoveredIdx === null ? 999 : Math.abs(idx - hoveredIdx);
      el.classList.toggle('near',   dist > 0 && dist <= 2);
      el.classList.toggle('active', dist === 0);

      if (dist === 0 && hoveredIdx !== null) {
        // Spawn bloom icons
        BLOOM_ICONS.forEach((icon, i) => {
          const ic = document.createElement('span');
          ic.className = `t-icon t-icon-${i}`;
          ic.textContent = icon;
          el.appendChild(ic);
        });
      }
    });
  }
}

// ═══════════════════════════════════════════════
//   INTERACTIVE LEFT DOODLE EYE TRACKING
// ═══════════════════════════════════════════════
function initDoodleEyeTracking() {
  const pLeft = $('doodle-pupil-left');
  const sLeft = $('doodle-shine-left');
  const pRight = $('doodle-pupil-right');
  const sRight = $('doodle-shine-right');
  const bubble = $('doodle-bubble');
  const mouth = $('doodle-mouth');
  if (!pLeft || !pRight) return;

  let ticking = false;
  let lastMx = window.innerWidth / 2, lastMy = window.innerHeight / 2;

  function updateEyePosition() {
    const svgEl = pLeft.ownerSVGElement;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width) return;

    // Socket centers inside SVG 180x200 viewBox: (65, 100) & (115, 100)
    const scaleX = rect.width / 180;
    const scaleY = rect.height / 200;

    const lx = rect.left + 65 * scaleX;
    const ly = rect.top + 100 * scaleY;
    const rx = rect.left + 115 * scaleX;
    const ry = rect.top + 100 * scaleY;

    // Calculate angles & distances (max displacement = 7px)
    const lAngle = Math.atan2(lastMy - ly, lastMx - lx);
    const lDist = Math.min(7, Math.hypot(lastMx - lx, lastMy - ly) / 30);
    const lpx = Math.cos(lAngle) * lDist;
    const lpy = Math.sin(lAngle) * lDist;

    const rAngle = Math.atan2(lastMy - ry, lastMx - rx);
    const rDist = Math.min(7, Math.hypot(lastMx - rx, lastMy - rx) / 30);
    const rpx = Math.cos(rAngle) * rDist;
    const rpy = Math.sin(rAngle) * rDist;

    pLeft.setAttribute('transform', `translate(${lpx.toFixed(2)}, ${lpy.toFixed(2)})`);
    sLeft?.setAttribute('transform', `translate(${lpx.toFixed(2)}, ${lpy.toFixed(2)})`);
    pRight.setAttribute('transform', `translate(${rpx.toFixed(2)}, ${rpy.toFixed(2)})`);
    sRight?.setAttribute('transform', `translate(${rpx.toFixed(2)}, ${rpy.toFixed(2)})`);

    ticking = false;
  }

  window.addEventListener('mousemove', e => {
    lastMx = e.clientX;
    lastMy = e.clientY;
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateEyePosition);
    }
  }, { passive: true });

  const mascotCard = $('doodle-mascot');
  if (mascotCard) {
    mascotCard.addEventListener('mouseenter', () => {
      if (bubble) bubble.textContent = "Hello! Let's craft an effective email! 🚀";
      if (mouth) mouth.setAttribute('d', 'M 65 125 Q 90 148 115 125');
    });
    mascotCard.addEventListener('mouseleave', () => {
      if (bubble) bubble.textContent = "Move cursor to guide my eyes! 👁️✨";
      if (mouth) mouth.setAttribute('d', 'M 72 128 Q 90 142 108 128');
    });
  }
}

// ═══════════════════════════════════════════════
//   ANIMATED KEYBOARD — 3D background
// ═══════════════════════════════════════════════
const KB_ROWS = [
  ['esc','1','2','3','4','5','6','7','8','9','0','-','=','⌫'],
  ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['caps','A','S','D','F','G','H','J','K','L',';',"'",'↵'],
  ['shift','Z','X','C','V','B','N','M',',','.','/','shift'],
  ['⌘','alt','space','alt','⌘','←','↑','↓','→'],
];
const KB_SEQUENCE = ['H','E','Y',' ','S','A','R','A','H','↵','W','E','L','L'];

function initAnimatedKeyboard() {
  const rowsEl = $('keyboard-rows');
  if (!rowsEl) return;

  rowsEl.innerHTML = '';

  // Build keys
  KB_ROWS.forEach(row => {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'keyboard-row';

    row.forEach(key => {
      const k = document.createElement('span');
      k.className = 'keycap';
      if (key === 'space') k.classList.add('key-space');
      else if (key.length > 1) k.classList.add('key-wide');
      k.textContent = key;
      k.dataset.key = key;
      rowDiv.appendChild(k);
    });

    rowsEl.appendChild(rowDiv);
  });

  // Typing animation
  let seqIdx = 0;
  setInterval(() => {
    const activeKey = KB_SEQUENCE[seqIdx % KB_SEQUENCE.length];
    seqIdx++;

    rowsEl.querySelectorAll('.keycap').forEach(k => {
      const match = activeKey === ' '
        ? k.dataset.key === 'space'
        : k.dataset.key === activeKey;
      k.classList.toggle('key-active', match);
    });
  }, 620);
}

// ── SUCCESS CELEBRATION OVERLAY ────────────────────
function showSuccessOverlay(params, wasAI, wordCount, toneLabel) {
  const overlay = $('success-overlay');
  if (!overlay) return;

  const badges = $('sov-badges');
  if (badges) {
    const items = [
      wasAI ? '✦ AI-Personalized' : '📄 Template',
      `📝 ${wordCount} words`,
      `🎯 ${toneLabel} tone`,
      `🏢 ${params.company}`,
    ];
    badges.innerHTML = items.map(b =>
      `<span class="sov-badge">${b}</span>`
    ).join('');
  }

  overlay.style.display = 'flex';
  // Auto-dismiss after 3.8s
  clearTimeout(overlay._timer);
  overlay._timer = setTimeout(dismissSuccess, 3800);
}

function dismissSuccess() {
  const overlay = $('success-overlay');
  if (!overlay) return;
  overlay.classList.add('sov-fade-out');
  setTimeout(() => {
    overlay.style.display = 'none';
    overlay.classList.remove('sov-fade-out');
  }, 400);
}

// ── LIVE SUBJECT PREVIEW ────────────────────────────
function updateSubjectPreview() {
  const name    = $('f-name')?.value.trim() || '';
  const degree  = $('f-degree')?.value.trim() || '';
  const company = $('f-company')?.value.trim() || '';
  const jobtitle = $('f-jobtitle')?.value.trim() || '';
  const purpose = $('f-purpose')?.value || 'internship';

  const purposeLabel = {
    'internship':       'Internship',
    'full-time job':    'Application',
    'campus placement': 'Campus Placement',
    'networking':       'Introduction',
    'mentorship':       'Mentorship Request',
    'freelance':        'Freelance',
    'research':         'Research Collaboration',
  }[purpose] || 'Application';

  const prevRow = $('subj-preview-row');
  const prevVal = $('subj-preview-val');
  if (!prevRow || !prevVal) return;

  if (company || jobtitle) {
    const subj = [jobtitle, purposeLabel, name ? `— ${name}` : ''].filter(Boolean).join(' ');
    prevVal.textContent = subj || '—';
    prevRow.style.display = 'flex';
  } else {
    prevRow.style.display = 'none';
  }
}

// ── INIT ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const safeRun = (fn, name) => {
    try { if (typeof fn === 'function') fn(); }
    catch (e) { console.warn('[Init Warning] ' + name + ' failed:', e); }
  };

  safeRun(buildChips, 'buildChips');
  safeRun(animateCounters, 'animateCounters');
  safeRun(initSolarHeat, 'initSolarHeat');
  safeRun(initCyberRipple, 'initCyberRipple');
  safeRun(initNeonGrassButtons, 'initNeonGrassButtons');
  safeRun(initTitleBloom, 'initTitleBloom');
  safeRun(initDoodleEyeTracking, 'initDoodleEyeTracking');
  safeRun(initAnimatedKeyboard, 'initAnimatedKeyboard');

  // Check API key and show banner if missing
  safeRun(checkApiKeyBanner, 'checkApiKeyBanner');

  // Attach live subject preview listeners
  ['f-company', 'f-jobtitle', 'f-name', 'f-purpose'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('input', updateSubjectPreview);
    if (el && el.tagName === 'SELECT') el.addEventListener('change', updateSubjectPreview);
  });
});

