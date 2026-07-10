import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mysql from 'mysql2/promise';

const DB_FILE = path.join(process.cwd(), 'db.json');

// Helper: Secure password hashing
export function hashPassword(password: string): string {
  return crypto.createHmac('sha256', 'resume_analyzer_salt_key_2026').update(password).digest('hex');
}

// Check if MySQL environment is configured
const isMysqlConfigured = !!(
  process.env.DB_HOST &&
  process.env.DB_USER &&
  process.env.DB_NAME
);

let pool: mysql.Pool | null = null;
let useMysql = false;

// Initialize Database connection
export async function initDatabase() {
  if (!isMysqlConfigured) {
    console.log('[DB] MySQL environment variables not fully configured. Using file-based JSON DB fallback.');
    ensureJsonDbExists();
    return;
  }

  try {
    console.log(`[DB] Attempting connection to MySQL at ${process.env.DB_HOST}:${process.env.DB_PORT || 3306}...`);
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME,
      port: Number(process.env.DB_PORT) || 3306,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 10000 // 10s timeout
    });

    // Test the connection
    const connection = await pool.getConnection();
    console.log('[DB] Successfully connected to MySQL database.');
    connection.release();

    // Verify and bootstrap tables
    await verifyAndCreateTables();
    useMysql = true;
  } catch (err: any) {
    console.error('[DB] Failed to connect to MySQL database:', err.message);
    console.log('[DB] Falling back to file-based JSON DB to ensure zero-crash startup.');
    useMysql = false;
    ensureJsonDbExists();
  }
}

// Ensure the local JSON DB exists
function ensureJsonDbExists() {
  if (!fs.existsSync(DB_FILE)) {
    const initialDb = {
      users: [
        {
          id: 'admin-id-1',
          email: 'admin@analyzer.ai',
          name: 'System Admin',
          passwordHash: hashPassword('admin123'),
          role: 'admin',
          createdAt: new Date().toISOString()
        },
        {
          id: 'demo-id-2',
          email: 'demo@analyzer.ai',
          name: 'Alex Developer',
          passwordHash: hashPassword('demo123'),
          role: 'user',
          createdAt: new Date().toISOString()
        }
      ],
      resumes: [
        {
          id: 'resume-demo-1',
          userId: 'demo-id-2',
          fileName: 'Alex_Developer_Resume.pdf',
          fileType: 'application/pdf',
          fileSize: 124500,
          text: `Alex Developer\nEmail: alex@developer.com\nPhone: (555) 019-2834\nWebsite: github.com/alexdev\n\nPROFESSIONAL SUMMARY\nExperienced Frontend Developer with 2+ years of experience building modern web applications. Proficient in React, JavaScript, and Tailwind CSS. Passionate about beautiful UI and UX, looking for a software engineering role.\n\nTECHNICAL SKILLS\nFrontend: HTML5, CSS3, JavaScript (ES6+), React, Tailwind CSS\nTools: Git, GitHub, VS Code\nLearning: Python, SQL\n\nEXPERIENCE\nJunior Frontend Developer | TechStart Inc. | 2024 - Present\n- Built 10+ responsive landing pages using React and Tailwind CSS, increasing user engagement by 15%.\n- Collaborated with UX designers to translate high-fidelity wireframes into clean, interactive code.\n- Refactored legacy code, improving application load speed by 20%.\n\nPROJECTS\nPersonal Task Manager\n- Developed a React-based todo application with local storage persistence and state management.\n- Styled the UI with Tailwind CSS for a fully responsive, mobile-first design.\n\nEDUCATION\nB.S. Computer Science | State University | Graduated 2024`,
          uploadedAt: new Date(Date.now() - 3600000).toISOString()
        }
      ],
      analyses: [
        {
          id: 'analysis-demo-1',
          resumeId: 'resume-demo-1',
          userId: 'demo-id-2',
          atsScore: 72,
          summary: "Frontend Developer resume showcasing solid foundation in React and Tailwind CSS with 2 years of professional experience.",
          strengths: [
            "Clear technical skills section focusing on frontend development.",
            "Demonstrated metrics in work experience (15% engagement, 20% load speed).",
            "Responsive and mobile-first focus in personal projects."
          ],
          weaknesses: [
            "Missing backend and database skills which are critical for Full Stack roles.",
            "Lack of cloud computing/deployment experience (AWS, Azure, Docker).",
            "Professional summary is a bit generic and could highlight achievements better."
          ],
          missingSkills: ["Java", "Spring Boot", "SQL", "MySQL", "AWS", "Docker", "REST API"],
          grammarSuggestions: [
            "Ensure standard casing: change 'todo' to 'to-do'.",
            "Change 'Passionated' to 'Passionate' in summary."
          ],
          projectSuggestions: [
            "Rewrite 'Personal Task Manager' description to highlight technical challenges overcome (e.g. state synchronization, custom hooks).",
            "Include a deployment link (e.g. Vercel, Netlify) to make the project instantly reviewable."
          ],
          recommendedJobs: [
            {
              jobTitle: "Software Engineer",
              matchPercentage: 78,
              requiredSkills: ["React", "JavaScript", "HTML5", "CSS3", "Git"],
              missingSkills: ["SQL"]
            },
            {
              jobTitle: "Full Stack Developer",
              matchPercentage: 55,
              requiredSkills: ["React", "JavaScript", "SQL", "Java", "Spring Boot"],
              missingSkills: ["SQL", "Java", "Spring Boot"]
            }
          ],
          improvedSummary: "Metrics-driven Frontend Developer with 2+ years of professional experience building high-performance web applications in React and modern JavaScript. Proven record of accelerating page load times by 20% and driving a 15% boost in user engagement. Skilled in collaborating across functional teams to build elegant, mobile-first digital products.",
          improvedProjects: "• Architected and deployed a highly interactive 'Personal Task Manager' using React state hooks and localStorage APIs, delivering offline capability.\n• Designed and optimized responsive layouts using Tailwind CSS, achieving consistent UX across all major browsers with 0 legacy stylesheet overhead.",
          improvedSkills: "• Languages: JavaScript (ES6+), TypeScript, HTML5, CSS3, Python, SQL\n• Frameworks/Libraries: React, Vite, Node.js, Express, Tailwind CSS\n• Developer Tools: Git, GitHub, VS Code, Chrome DevTools",
          improvedAchievements: "• Reduced legacy frontend loading times by 20% through component refactoring and lazy loading.\n• Successfully collaborated on 10+ visual products, driving an average 15% increase in core user metrics.",
          improvedStrengths: "Strong analytical frontend execution, team cooperation, modern CSS styling patterns, and user-centric responsive development.",
          overallFeedback: "This is a clean, well-structured resume that clearly conveys frontend proficiency. To advance, you should acquire relational database knowledge (SQL/MySQL) and backend frameworks (Spring Boot/Java) to unlock highly competitive Full-Stack opportunities.",
          analyzedAt: new Date(Date.now() - 3600000).toISOString()
        }
      ]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
  }
}

// Verify tables are created on startup
async function verifyAndCreateTables() {
  if (!pool) return;

  const connection = await pool.getConnection();
  try {
    console.log('[DB] Verifying database tables exist...');
    
    // Create Users
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` VARCHAR(255) PRIMARY KEY,
        \`email\` VARCHAR(255) UNIQUE NOT NULL,
        \`name\` VARCHAR(255) NOT NULL,
        \`passwordHash\` VARCHAR(255) NOT NULL,
        \`role\` VARCHAR(50) NOT NULL DEFAULT 'user',
        \`createdAt\` DATETIME NOT NULL,
        INDEX \`idx_users_email\` (\`email\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create Resumes
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`resumes\` (
        \`id\` VARCHAR(255) PRIMARY KEY,
        \`userId\` VARCHAR(255) NOT NULL,
        \`fileName\` VARCHAR(255) NOT NULL,
        \`fileType\` VARCHAR(100) NOT NULL,
        \`fileSize\` INT NOT NULL,
        \`text\` LONGTEXT NOT NULL,
        \`uploadedAt\` DATETIME NOT NULL,
        FOREIGN KEY (\`userId\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
        INDEX \`idx_resumes_userId\` (\`userId\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create Analyses
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`analyses\` (
        \`id\` VARCHAR(255) PRIMARY KEY,
        \`resumeId\` VARCHAR(255) NOT NULL,
        \`userId\` VARCHAR(255) NOT NULL,
        \`atsScore\` INT NOT NULL,
        \`summary\` TEXT NOT NULL,
        \`strengths\` JSON NOT NULL,
        \`weaknesses\` JSON NOT NULL,
        \`missingSkills\` JSON NOT NULL,
        \`grammarSuggestions\` JSON NOT NULL,
        \`projectSuggestions\` JSON NOT NULL,
        \`recommendedJobs\` JSON NOT NULL,
        \`improvedSummary\` TEXT,
        \`improvedProjects\` TEXT,
        \`improvedSkills\` TEXT,
        \`improvedAchievements\` TEXT,
        \`improvedStrengths\` TEXT,
        \`overallFeedback\` TEXT,
        \`analyzedAt\` DATETIME NOT NULL,
        FOREIGN KEY (\`resumeId\`) REFERENCES \`resumes\` (\`id\`) ON DELETE CASCADE,
        FOREIGN KEY (\`userId\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
        INDEX \`idx_analyses_userId\` (\`userId\`),
        INDEX \`idx_analyses_resumeId\` (\`resumeId\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Seed default admin and user
    const [rows]: any = await connection.query('SELECT COUNT(*) as count FROM `users`');
    if (rows[0].count === 0) {
      console.log('[DB] Seeding default credentials into MySQL users table...');
      await connection.query(`
        INSERT INTO \`users\` (\`id\`, \`email\`, \`name\`, \`passwordHash\`, \`role\`, \`createdAt\`)
        VALUES 
          ('admin-id-1', 'admin@analyzer.ai', 'System Admin', ?, 'admin', NOW()),
          ('demo-id-2', 'demo@analyzer.ai', 'Alex Developer', ?, 'user', NOW())
      `, [hashPassword('admin123'), hashPassword('demo123')]);
    }

    console.log('[DB] Database verification completed successfully.');
  } finally {
    connection.release();
  }
}

// Read JSON DB file safely
function readJsonDb(): any {
  try {
    ensureJsonDbExists();
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch (err) {
    console.error('[DB] Error reading db.json:', err);
    return { users: [], resumes: [], analyses: [] };
  }
}

// Write JSON DB file safely
function writeJsonDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('[DB] Error writing db.json:', err);
  }
}

/* ==========================================================================
   UNIFIED DATABASE INTERFACE FUNCTIONS
   ========================================================================== */

// USER OPERATIONS
export async function getUsers(): Promise<any[]> {
  if (useMysql && pool) {
    const [rows] = await pool.query('SELECT * FROM `users` ORDER BY `createdAt` DESC');
    return rows as any[];
  } else {
    const db = readJsonDb();
    return db.users;
  }
}

export async function getUserByEmail(email: string): Promise<any | null> {
  const cleanEmail = email.toLowerCase().trim();
  if (useMysql && pool) {
    const [rows]: any = await pool.query('SELECT * FROM `users` WHERE LOWER(`email`) = ?', [cleanEmail]);
    return rows.length > 0 ? rows[0] : null;
  } else {
    const db = readJsonDb();
    return db.users.find((u: any) => u.email.toLowerCase() === cleanEmail) || null;
  }
}

export async function getUserById(id: string): Promise<any | null> {
  if (useMysql && pool) {
    const [rows]: any = await pool.query('SELECT * FROM `users` WHERE `id` = ?', [id]);
    return rows.length > 0 ? rows[0] : null;
  } else {
    const db = readJsonDb();
    return db.users.find((u: any) => u.id === id) || null;
  }
}

export async function createUser(user: any): Promise<void> {
  if (useMysql && pool) {
    await pool.query(
      'INSERT INTO `users` (`id`, `email`, `name`, `passwordHash`, `role`, `createdAt`) VALUES (?, ?, ?, ?, ?, ?)',
      [user.id, user.email.toLowerCase(), user.name, user.passwordHash, user.role, new Date(user.createdAt)]
    );
  } else {
    const db = readJsonDb();
    db.users.push(user);
    writeJsonDb(db);
  }
}

export async function deleteUser(id: string): Promise<void> {
  if (useMysql && pool) {
    await pool.query('DELETE FROM `users` WHERE `id` = ?', [id]);
  } else {
    const db = readJsonDb();
    db.users = db.users.filter((u: any) => u.id !== id);
    db.resumes = db.resumes.filter((r: any) => r.userId !== id);
    db.analyses = db.analyses.filter((a: any) => a.userId !== id);
    writeJsonDb(db);
  }
}

export async function resetPassword(email: string, passwordHash: string): Promise<boolean> {
  const cleanEmail = email.toLowerCase().trim();
  if (useMysql && pool) {
    const [result]: any = await pool.query('UPDATE `users` SET `passwordHash` = ? WHERE LOWER(`email`) = ?', [passwordHash, cleanEmail]);
    return result.affectedRows > 0;
  } else {
    const db = readJsonDb();
    const userIndex = db.users.findIndex((u: any) => u.email.toLowerCase() === cleanEmail);
    if (userIndex === -1) return false;
    db.users[userIndex].passwordHash = passwordHash;
    writeJsonDb(db);
    return true;
  }
}

// RESUME OPERATIONS
export async function getResumes(): Promise<any[]> {
  if (useMysql && pool) {
    const [rows] = await pool.query('SELECT * FROM `resumes` ORDER BY `uploadedAt` DESC');
    return rows as any[];
  } else {
    const db = readJsonDb();
    return db.resumes;
  }
}

export async function getResumeById(id: string): Promise<any | null> {
  if (useMysql && pool) {
    const [rows]: any = await pool.query('SELECT * FROM `resumes` WHERE `id` = ?', [id]);
    return rows.length > 0 ? rows[0] : null;
  } else {
    const db = readJsonDb();
    return db.resumes.find((r: any) => r.id === id) || null;
  }
}

export async function createResume(resume: any): Promise<void> {
  if (useMysql && pool) {
    await pool.query(
      'INSERT INTO `resumes` (`id`, `userId`, `fileName`, `fileType`, `fileSize`, `text`, `uploadedAt`) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [resume.id, resume.userId, resume.fileName, resume.fileType, resume.fileSize, resume.text, new Date(resume.uploadedAt)]
    );
  } else {
    const db = readJsonDb();
    db.resumes.push(resume);
    writeJsonDb(db);
  }
}

export async function deleteResume(id: string): Promise<void> {
  if (useMysql && pool) {
    await pool.query('DELETE FROM `resumes` WHERE `id` = ?', [id]);
  } else {
    const db = readJsonDb();
    db.resumes = db.resumes.filter((r: any) => r.id !== id);
    db.analyses = db.analyses.filter((a: any) => a.resumeId !== id);
    writeJsonDb(db);
  }
}

// ANALYSIS OPERATIONS
export async function getAnalyses(): Promise<any[]> {
  if (useMysql && pool) {
    const [rows] = await pool.query('SELECT * FROM `analyses` ORDER BY `analyzedAt` DESC');
    // Parse JSON columns in MySQL
    return (rows as any[]).map(row => parseJsonColumns(row));
  } else {
    const db = readJsonDb();
    return db.analyses;
  }
}

export async function getAnalysisById(id: string): Promise<any | null> {
  if (useMysql && pool) {
    const [rows]: any = await pool.query('SELECT * FROM `analyses` WHERE `id` = ?', [id]);
    return rows.length > 0 ? parseJsonColumns(rows[0]) : null;
  } else {
    const db = readJsonDb();
    return db.analyses.find((a: any) => a.id === id) || null;
  }
}

export async function createAnalysis(analysis: any): Promise<void> {
  if (useMysql && pool) {
    await pool.query(
      `INSERT INTO \`analyses\` (
        \`id\`, \`resumeId\`, \`userId\`, \`atsScore\`, \`summary\`, 
        \`strengths\`, \`weaknesses\`, \`missingSkills\`, \`grammarSuggestions\`, \`projectSuggestions\`, \`recommendedJobs\`, 
        \`improvedSummary\`, \`improvedProjects\`, \`improvedSkills\`, \`improvedAchievements\`, \`improvedStrengths\`, \`overallFeedback\`, \`analyzedAt\`
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        analysis.id,
        analysis.resumeId,
        analysis.userId,
        analysis.atsScore,
        analysis.summary,
        JSON.stringify(analysis.strengths),
        JSON.stringify(analysis.weaknesses),
        JSON.stringify(analysis.missingSkills),
        JSON.stringify(analysis.grammarSuggestions),
        JSON.stringify(analysis.projectSuggestions),
        JSON.stringify(analysis.recommendedJobs),
        analysis.improvedSummary,
        analysis.improvedProjects,
        analysis.improvedSkills,
        analysis.improvedAchievements,
        analysis.improvedStrengths,
        analysis.overallFeedback,
        new Date(analysis.analyzedAt)
      ]
    );
  } else {
    const db = readJsonDb();
    db.analyses.push(analysis);
    writeJsonDb(db);
  }
}

export async function getAnalysesByUserId(userId: string): Promise<any[]> {
  if (useMysql && pool) {
    const [rows] = await pool.query('SELECT * FROM `analyses` WHERE `userId` = ? ORDER BY `analyzedAt` DESC', [userId]);
    return (rows as any[]).map(row => parseJsonColumns(row));
  } else {
    const db = readJsonDb();
    return db.analyses.filter((a: any) => a.userId === userId);
  }
}

// Utility: parse JSON strings from MySQL columns
function parseJsonColumns(row: any): any {
  if (!row) return row;
  const copy = { ...row };
  
  const jsonKeys = ['strengths', 'weaknesses', 'missingSkills', 'grammarSuggestions', 'projectSuggestions', 'recommendedJobs'];
  jsonKeys.forEach(key => {
    if (copy[key]) {
      if (typeof copy[key] === 'string') {
        try {
          copy[key] = JSON.parse(copy[key]);
        } catch {
          copy[key] = [];
        }
      }
    } else {
      copy[key] = [];
    }
  });
  
  return copy;
}
