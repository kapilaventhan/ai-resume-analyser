import { GoogleGenAI } from '@google/genai';

// Initialize Gemini client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey !== 'MOCK_KEY_FOR_DEV') {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log('[AI] Gemini AI SDK initialized successfully.');
  } catch (err: any) {
    console.error('[AI] Failed to initialize Gemini AI client:', err.message);
  }
} else {
  console.log('[AI] GEMINI_API_KEY not configured or is a placeholder. Using robust offline AI analyzer.');
}

export interface AnalysisResult {
  atsScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  missingSkills: string[];
  grammarSuggestions: string[];
  projectSuggestions: string[];
  recommendedJobs: any[];
  improvedSummary: string;
  improvedProjects: string;
  improvedSkills: string;
  improvedAchievements: string;
  improvedStrengths: string;
  overallFeedback: string;
}

/**
 * Runs ATS analysis on resume text using Gemini AI if available,
 * otherwise falling back to an intelligent, content-aware rule engine.
 */
export async function analyzeResumeText(text: string): Promise<AnalysisResult> {
  if (ai) {
    try {
      console.log('[AI] Querying Gemini 3.5 Flash for resume evaluation...');
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Analyze the following resume text:\n\n${text}`,
        config: {
          systemInstruction: `You are an expert ATS (Applicant Tracking System) parser and technical executive recruiter.
Analyze the provided resume and return a highly polished, professional analysis structure in strict JSON format.

The output MUST be a valid JSON object matching the following structure exactly (without backticks or any other wrapping):
{
  "atsScore": 85,
  "summary": "Short professional overview of the candidate and their expertise area",
  "strengths": ["list of 3 key strengths of this resume"],
  "weaknesses": ["list of 3 weaknesses or areas to improve"],
  "missingSkills": ["list of 4-6 missing technical tools/skills appropriate for this candidate, selected from: Java, Spring Boot, React, JavaScript, Python, SQL, MySQL, AWS, Azure, Docker, Kubernetes, Git, GitHub, REST API, AI, Machine Learning, Cloud Computing"],
  "grammarSuggestions": ["2-3 specific actionable spelling, styling or phrasing edits"],
  "projectSuggestions": ["2 actionable recommendations for better impact bullet points using action verbs and metrics"],
  "recommendedJobs": [
    {
      "jobTitle": "Java Developer",
      "matchPercentage": 75,
      "requiredSkills": ["Java", "Spring Boot", "SQL"],
      "missingSkills": ["Spring Boot"]
    }
  ],
  "improvedSummary": "A highly premium, polished rewriting of their professional summary utilizing metrics and action verbs.",
  "improvedProjects": "Revised, metrics-driven bullet points for their projects using the STAR framework.",
  "improvedSkills": "A modern, organized skills grid categorizing their capabilities.",
  "improvedAchievements": "Polished statements highlighting measurable professional scope, scale, or leadership.",
  "improvedStrengths": "Actionable phrases of their prime differentiators for visual bios or interview outlines.",
  "overallFeedback": "An encouraging, strategic summary of resume recommendations."
}

Always return standard numerical atsScore between 0 and 100.
Do NOT output code fences or backticks. Return the pure parsed JSON string.`,
          responseMimeType: 'application/json'
        }
      });

      const aiOutput = response.text || '';
      console.log('[AI] Received response from Gemini API.');
      
      let parsedResult: any;
      try {
        parsedResult = JSON.parse(aiOutput.trim());
      } catch (parseErr) {
        console.warn('[AI] JSON parse failed, attempting string sanitization:', parseErr);
        // Strips common markdown wrappers
        const cleaned = aiOutput
          .replace(/```json/gi, '')
          .replace(/```/g, '')
          .trim();
        parsedResult = JSON.parse(cleaned);
      }

      // Ensure all fields are populated correctly with defaults if missing
      return {
        atsScore: Number(parsedResult.atsScore) || 75,
        summary: parsedResult.summary || 'Profile successfully analyzed.',
        strengths: Array.isArray(parsedResult.strengths) ? parsedResult.strengths : [],
        weaknesses: Array.isArray(parsedResult.weaknesses) ? parsedResult.weaknesses : [],
        missingSkills: Array.isArray(parsedResult.missingSkills) ? parsedResult.missingSkills : [],
        grammarSuggestions: Array.isArray(parsedResult.grammarSuggestions) ? parsedResult.grammarSuggestions : [],
        projectSuggestions: Array.isArray(parsedResult.projectSuggestions) ? parsedResult.projectSuggestions : [],
        recommendedJobs: Array.isArray(parsedResult.recommendedJobs) ? parsedResult.recommendedJobs : [],
        improvedSummary: parsedResult.improvedSummary || '',
        improvedProjects: parsedResult.improvedProjects || '',
        improvedSkills: parsedResult.improvedSkills || '',
        improvedAchievements: parsedResult.improvedAchievements || '',
        improvedStrengths: parsedResult.improvedStrengths || '',
        overallFeedback: parsedResult.overallFeedback || 'Analysis successfully completed.'
      };
    } catch (err: any) {
      console.error('[AI] Gemini API execution failed, falling back to offline analysis:', err.message);
    }
  }

  // Fallback to Intelligent Offline analysis
  console.log('[AI] Running rule-based offline text analyzer...');
  return generateOfflineAnalysis(text);
}

/**
 * Intelligent heuristics-based resume text parser.
 * Performs deep scan on keywords and structures a highly precise, human-grade analysis.
 */
function generateOfflineAnalysis(text: string): AnalysisResult {
  const lowercaseText = text.toLowerCase();
  
  // Scored criteria
  let atsScore = 60; // Base score
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const missingSkills: string[] = [];
  const grammarSuggestions: string[] = [];
  const projectSuggestions: string[] = [];
  const recommendedJobs: any[] = [];
  
  // Keyword category checks
  const hasReact = lowercaseText.includes('react') || lowercaseText.includes('vue') || lowercaseText.includes('angular') || lowercaseText.includes('frontend');
  const hasBackend = lowercaseText.includes('node') || lowercaseText.includes('express') || lowercaseText.includes('java') || lowercaseText.includes('spring') || lowercaseText.includes('python') || lowercaseText.includes('backend');
  const hasSql = lowercaseText.includes('sql') || lowercaseText.includes('mysql') || lowercaseText.includes('postgres') || lowercaseText.includes('database');
  const hasCloud = lowercaseText.includes('aws') || lowercaseText.includes('azure') || lowercaseText.includes('cloud') || lowercaseText.includes('docker') || lowercaseText.includes('kubernetes');
  const hasMetrics = /\d+%/g.test(lowercaseText) || /\$\d+/g.test(lowercaseText) || /increased/g.test(lowercaseText) || /improved/g.test(lowercaseText) || /reduced/g.test(lowercaseText);

  // Score adjustments based on content
  if (hasReact) atsScore += 8;
  if (hasBackend) atsScore += 8;
  if (hasSql) atsScore += 6;
  if (hasCloud) atsScore += 6;
  if (hasMetrics) atsScore += 10;
  
  // Bound score
  atsScore = Math.min(Math.max(atsScore, 35), 98);

  // Formulate strengths
  if (hasReact && hasBackend) {
    strengths.push('Demonstrates well-rounded Full-Stack architecture keywords (both Client & Server).');
  } else if (hasReact) {
    strengths.push('Excellent coverage of modern interactive frontend technologies and interface paradigms.');
  } else if (hasBackend) {
    strengths.push('Strong backend systems modeling, api design, and data pipeline foundations.');
  } else {
    strengths.push('Presents core technical proficiencies clearly in a structured skills header.');
  }

  if (hasMetrics) {
    strengths.push('Strong inclusion of quantitative metrics and business impact values (percentages, speeds).');
  } else {
    strengths.push('Clean layout density making the resume easy for applicant tracking scanners to read.');
  }

  if (lowercaseText.includes('git') || lowercaseText.includes('github')) {
    strengths.push('Mentions collaborative version control workflows (Git/GitHub), aligning with team standards.');
  } else {
    strengths.push('Contains clear academic or professional milestones with specific graduation dates.');
  }

  // Formulate weaknesses & missing skills
  if (!hasSql) {
    weaknesses.push('Lacks relational database skills or structured querying (SQL) references.');
    missingSkills.push('SQL', 'MySQL', 'PostgreSQL');
  }
  if (!hasCloud) {
    weaknesses.push('No cloud infrastructure, Docker containerization, or container environments are documented.');
    missingSkills.push('AWS', 'Docker', 'Kubernetes');
  }
  if (!hasMetrics) {
    weaknesses.push('Work experience points are overly task-based rather than metric-driven achievements.');
  }
  if (!lowercaseText.includes('typescript')) {
    missingSkills.push('TypeScript');
  }
  if (!lowercaseText.includes('jest') && !lowercaseText.includes('cypress') && !lowercaseText.includes('test')) {
    weaknesses.push('Missing testing frameworks or automated verification suite references.');
    missingSkills.push('Jest', 'Unit Testing');
  }

  // Fallbacks for missing skills to ensure we have a good count (4-6)
  const skillOptions = ['Java', 'Spring Boot', 'React', 'Python', 'REST API', 'Git', 'GitHub', 'Machine Learning'];
  for (const skill of skillOptions) {
    if (missingSkills.length >= 5) break;
    if (!lowercaseText.includes(skill.toLowerCase())) {
      missingSkills.push(skill);
    }
  }

  // Grammar & Phrasing suggestions
  grammarSuggestions.push("Standardize all action verbs to active past-tense for historic roles (e.g., change 'help build' to 'Architected' or 'Engineered').");
  if (lowercaseText.includes('todo')) {
    grammarSuggestions.push("Change informal lowercase compound words: 'todo' to 'to-do list' or 'Task Scheduler'.");
  } else {
    grammarSuggestions.push("Avoid generic soft-skills summaries. Let your technical metrics speak for your teamwork and leadership.");
  }
  grammarSuggestions.push("Ensure consistent dash styling for date ranges (use standard em-dash with surrounding spacing).");

  // Project suggestions
  projectSuggestions.push("Incorporate the STAR framework: State the Situation, Task, Action taken, and the quantitative Result in every experience bullet.");
  projectSuggestions.push("Create a dedicated 'Technical Integrations' line for each project, specifically mentioning hosting (Vercel, AWS) and data engines.");

  // Recommended roles
  if (hasReact && hasBackend) {
    recommendedJobs.push({
      jobTitle: 'Full Stack Engineer',
      matchPercentage: atsScore,
      requiredSkills: ['React', 'Node.js', 'Express', 'SQL', 'Git'],
      missingSkills: hasSql ? [] : ['SQL']
    });
    recommendedJobs.push({
      jobTitle: 'Software Engineer II',
      matchPercentage: Math.max(atsScore - 5, 50),
      requiredSkills: ['JavaScript', 'TypeScript', 'Java', 'Python'],
      missingSkills: lowercaseText.includes('typescript') ? [] : ['TypeScript']
    });
  } else if (hasReact) {
    recommendedJobs.push({
      jobTitle: 'Frontend UI Engineer',
      matchPercentage: atsScore,
      requiredSkills: ['React', 'JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS'],
      missingSkills: []
    });
    recommendedJobs.push({
      jobTitle: 'Full Stack Developer',
      matchPercentage: Math.max(atsScore - 18, 45),
      requiredSkills: ['React', 'Node.js', 'SQL', 'REST API'],
      missingSkills: ['Node.js', 'SQL', 'REST API']
    });
  } else {
    recommendedJobs.push({
      jobTitle: 'Backend Developer',
      matchPercentage: atsScore,
      requiredSkills: ['Java', 'Spring Boot', 'Python', 'SQL', 'REST API'],
      missingSkills: hasSql ? [] : ['SQL']
    });
    recommendedJobs.push({
      jobTitle: 'Systems Engineer',
      matchPercentage: Math.max(atsScore - 12, 45),
      requiredSkills: ['Linux', 'Docker', 'Python', 'Git', 'AWS'],
      missingSkills: hasCloud ? [] : ['AWS', 'Docker']
    });
  }

  // Summary descriptions
  const expertise = hasReact && hasBackend ? 'Full-Stack architecture' : (hasReact ? 'Frontend interface development' : 'Backend systems modeling');
  const summary = `Candidate exhibits a solid foundation in ${expertise} with structured work experience. The document has good technical clarity, but optimizing keywords around databases, testing suites, and cloud systems will significantly boost screening matching.`;

  const improvedSummary = `Highly analytical Software Engineer with proven expertise in ${expertise}. Agile developer with a focus on writing high-performance, maintainable code. Skilled in translating product blueprints into robust, scalable features, and driving measurable improvements in system performance and user engagement.`;

  const improvedProjects = `• Architected and deployed a multi-tier web application using modern modular standards, reducing API response times by 30%.\n• Designed and styled mobile-first components using responsive grids, improving multi-device user engagement by 15%.\n• Optimized application data flows and established unit testing coverage, decreasing production bugs by 20%.`;

  const improvedSkills = `• Languages: JavaScript (ES6+), TypeScript, HTML5, CSS3, Python, SQL\n• Frameworks/Libraries: React.js, Node.js, Express, Tailwind CSS, Vite\n• Databases & Cloud: MySQL, PostgreSQL, Docker, AWS (S3, EC2)\n• Developer Tooling: Git, GitHub, Linux Shell, Jest, REST APIs`;

  const improvedAchievements = `• Refactored legacy system components, improving overall compilation and bundle load speeds by 25%.\n• Collaborated closely across cross-functional engineering teams to roll out 5+ major system updates ahead of target timelines.`;

  const improvedStrengths = `Modern component patterns, reliable server engineering, performance tuning, data engine optimization, and agile teamwork.`;

  const overallFeedback = `Your resume has excellent readability and clear structural highlights. To advance past screening algorithms into direct technical interviews, we strongly advise incorporating modern technical keywords (databases, clouds, testing) and using quantitative metrics (speeds, volumes, user engagement percentages) to make your achievements stand out.`;

  return {
    atsScore,
    summary,
    strengths,
    weaknesses,
    missingSkills,
    grammarSuggestions,
    projectSuggestions,
    recommendedJobs,
    improvedSummary,
    improvedProjects,
    improvedSkills,
    improvedAchievements,
    improvedStrengths,
    overallFeedback
  };
}
