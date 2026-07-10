import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { fileURLToPath } from 'url';

// Import our custom modules
import { 
  initDatabase, 
  hashPassword,
  getUsers,
  getUserByEmail,
  getUserById,
  createUser,
  deleteUser,
  resetPassword,
  getResumes,
  getResumeById,
  createResume,
  deleteResume,
  getAnalyses,
  getAnalysisById,
  createAnalysis,
  getAnalysesByUserId
} from './server-db.js';

import { extractTextFromFile } from './server-pdf.js';
import { analyzeResumeText } from './server-analysis.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

// Helper: Custom JWT-like session token
function generateToken(user: { id: string; email: string; role: string }): string {
  const payload = JSON.stringify({
    id: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  });
  const signature = crypto.createHmac('sha256', 'resume_analyzer_token_secret_2026').update(payload).digest('hex');
  return Buffer.from(payload).toString('base64') + '.' + signature;
}

function verifyToken(token: string): any | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const payloadStr = Buffer.from(parts[0], 'base64').toString('utf-8');
    const signature = parts[1];
    const expectedSignature = crypto.createHmac('sha256', 'resume_analyzer_token_secret_2026').update(payloadStr).digest('hex');
    if (signature !== expectedSignature) return null;
    const payload = JSON.parse(payloadStr);
    if (Date.now() > payload.exp) return null; // Expired
    return payload;
  } catch {
    return null;
  }
}

// Express app setup
const app = express();

// Set limits to support large base64 document payloads
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ limit: '20mb', extended: true }));

// Standard CORS configuration middleware
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Middleware: Authenticated User Extraction (JWT Check)
async function authenticateToken(req: any, res: any, next: any) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Authorization header with bearer token is required' });
    }
    
    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({ error: 'Token is invalid, malformed, or expired' });
    }
    
    // Double check user still exists
    const user = await getUserById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'User account associated with this token no longer exists' });
    }

    req.user = decoded;
    next();
  } catch (err: any) {
    console.error('[AUTH] Authentication middleware failure:', err);
    res.status(500).json({ error: 'Internal system authentication failure', details: err.message });
  }
}

// Middleware: Admin Only Check
function requireAdmin(req: any, res: any, next: any) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied: Admin permissions are required' });
  }
  next();
}

/* ==========================================================================
   AUTHENTICATION ENDPOINTS
   ========================================================================== */

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existing = await getUserByEmail(trimmedEmail);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const newUser = {
      id: 'user-' + crypto.randomUUID(),
      email: trimmedEmail,
      name: name.trim(),
      passwordHash: hashPassword(password),
      role: 'user',
      createdAt: new Date().toISOString()
    };

    await createUser(newUser);

    const token = generateToken(newUser);
    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (err: any) {
    console.error('[API] Register failed:', err);
    res.status(500).json({ error: 'Failed to complete user registration', details: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await getUserByEmail(email.trim());
    if (!user || user.passwordHash !== hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err: any) {
    console.error('[API] Login failed:', err);
    res.status(500).json({ error: 'Failed to process login', details: err.message });
  }
});

app.post('/api/forgot-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ error: 'Email and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    const hashed = hashPassword(newPassword);
    const success = await resetPassword(email, hashed);
    if (!success) {
      return res.status(404).json({ error: 'No user account found with this email address' });
    }

    res.json({ message: 'Password reset completed successfully' });
  } catch (err: any) {
    console.error('[API] Forgot-password failed:', err);
    res.status(500).json({ error: 'Failed to reset password', details: err.message });
  }
});

/* ==========================================================================
   RESUME & ANALYSIS ENDPOINTS
   ========================================================================== */

app.post('/api/upload', authenticateToken, async (req: any, res) => {
  try {
    const { fileName, fileType, fileSize, fileData, text } = req.body;
    
    if (!fileName) {
      return res.status(400).json({ error: 'File name is required' });
    }

    let extractedText = '';

    // Handle incoming base64 file data or backward-compatible direct text block
    if (fileData) {
      const mime = fileType || 'application/pdf';
      try {
        extractedText = await extractTextFromFile(fileData, fileName, mime);
      } catch (parseErr: any) {
        return res.status(400).json({ error: parseErr.message });
      }
    } else if (text) {
      extractedText = text;
    } else {
      return res.status(400).json({ error: 'Either fileData (Base64) or pre-extracted text is required' });
    }

    const newResume = {
      id: 'resume-' + crypto.randomUUID(),
      userId: req.user.id,
      fileName,
      fileType: fileType || 'text/plain',
      fileSize: fileSize || Buffer.byteLength(extractedText),
      text: extractedText,
      uploadedAt: new Date().toISOString()
    };

    await createResume(newResume);
    res.status(201).json(newResume);
  } catch (err: any) {
    console.error('[API] Upload failed:', err);
    res.status(500).json({ error: 'Failed to process resume upload', details: err.message });
  }
});

app.get('/api/resume/:id', authenticateToken, async (req: any, res) => {
  try {
    const resume = await getResumeById(req.params.id);
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }
    
    // Access control: Own resume or Admin permission
    if (resume.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied: Unauthorized to view this resume' });
    }
    
    res.json(resume);
  } catch (err: any) {
    console.error('[API] Get resume failed:', err);
    res.status(500).json({ error: 'Failed to retrieve resume details', details: err.message });
  }
});

app.delete('/api/resume/:id', authenticateToken, async (req: any, res) => {
  try {
    const resume = await getResumeById(req.params.id);
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    if (resume.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied: Unauthorized to delete this resume' });
    }

    await deleteResume(req.params.id);
    res.json({ message: 'Resume and associated analyses deleted successfully' });
  } catch (err: any) {
    console.error('[API] Delete resume failed:', err);
    res.status(500).json({ error: 'Failed to delete resume', details: err.message });
  }
});

app.post('/api/analyze', authenticateToken, async (req: any, res) => {
  try {
    const { resumeId, text } = req.body;
    if (!resumeId || !text) {
      return res.status(400).json({ error: 'Resume ID and resume text content are required' });
    }

    const resume = await getResumeById(resumeId);
    if (!resume) {
      return res.status(404).json({ error: 'Associated resume not found' });
    }

    if (resume.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied: Unauthorized to analyze this resume' });
    }

    console.log(`[API] Starting analysis for resume ID ${resumeId}...`);
    const parsedResult = await analyzeResumeText(text);

    const newAnalysis = {
      id: 'analysis-' + crypto.randomUUID(),
      resumeId,
      userId: req.user.id,
      atsScore: parsedResult.atsScore || 70,
      summary: parsedResult.summary || "Resume analyzed successfully.",
      strengths: parsedResult.strengths || [],
      weaknesses: parsedResult.weaknesses || [],
      missingSkills: parsedResult.missingSkills || [],
      grammarSuggestions: parsedResult.grammarSuggestions || [],
      projectSuggestions: parsedResult.projectSuggestions || [],
      recommendedJobs: parsedResult.recommendedJobs || [],
      improvedSummary: parsedResult.improvedSummary || "",
      improvedProjects: parsedResult.improvedProjects || "",
      improvedSkills: parsedResult.improvedSkills || "",
      improvedAchievements: parsedResult.improvedAchievements || "",
      improvedStrengths: parsedResult.improvedStrengths || "",
      overallFeedback: parsedResult.overallFeedback || "Analysis successfully generated.",
      analyzedAt: new Date().toISOString()
    };

    await createAnalysis(newAnalysis);
    res.json(newAnalysis);
  } catch (err: any) {
    console.error('[API] Analyze failed:', err);
    res.status(500).json({ error: 'Failed to complete resume analysis', details: err.message });
  }
});

app.get('/api/analysis/:id', authenticateToken, async (req: any, res) => {
  try {
    const analysis = await getAnalysisById(req.params.id);
    if (!analysis) {
      return res.status(404).json({ error: 'Analysis report not found' });
    }
    
    if (analysis.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied: Unauthorized to view this analysis' });
    }
    
    res.json(analysis);
  } catch (err: any) {
    console.error('[API] Get analysis failed:', err);
    res.status(500).json({ error: 'Failed to retrieve analysis details', details: err.message });
  }
});

app.get('/api/recommend-jobs', authenticateToken, async (req: any, res) => {
  try {
    const userAnalyses = await getAnalysesByUserId(req.user.id);
    if (userAnalyses.length === 0) {
      return res.json([]);
    }
    
    // Sort by latest analyzed time
    const sorted = userAnalyses.sort((a: any, b: any) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime());
    res.json(sorted[0].recommendedJobs || []);
  } catch (err: any) {
    console.error('[API] Get job recommendations failed:', err);
    res.status(500).json({ error: 'Failed to fetch recommended jobs', details: err.message });
  }
});

// Alias route for job recommendations spec compatibility
app.get('/api/jobs', authenticateToken, async (req: any, res) => {
  try {
    const userAnalyses = await getAnalysesByUserId(req.user.id);
    if (userAnalyses.length === 0) {
      return res.json([]);
    }
    const sorted = userAnalyses.sort((a: any, b: any) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime());
    res.json(sorted[0].recommendedJobs || []);
  } catch (err: any) {
    console.error('[API] Get jobs failed:', err);
    res.status(500).json({ error: 'Failed to fetch recommended jobs', details: err.message });
  }
});

// GET profile endpoint for user spec compatibility
app.get('/api/profile', authenticateToken, async (req: any, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User profile not found' });
    }
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    });
  } catch (err: any) {
    console.error('[API] Get profile failed:', err);
    res.status(500).json({ error: 'Failed to fetch user profile', details: err.message });
  }
});

// DELETE history endpoint (supports both analysis and resume deletion)
app.delete('/api/history/:id', authenticateToken, async (req: any, res) => {
  try {
    // Attempt deleting direct analysis
    const analysis = await getAnalysisById(req.params.id);
    if (analysis) {
      if (analysis.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied: Unauthorized to delete this analysis' });
      }
      await deleteResume(analysis.resumeId); // Cascade deletes both resume & analysis
      return res.json({ message: 'Analysis and resume history deleted successfully' });
    }

    // Attempt deleting direct resume instead
    const resume = await getResumeById(req.params.id);
    if (resume) {
      if (resume.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied: Unauthorized to delete this resume' });
      }
      await deleteResume(req.params.id);
      return res.json({ message: 'Resume and associated analyses deleted successfully' });
    }

    res.status(404).json({ error: 'Record history item not found with provided ID' });
  } catch (err: any) {
    console.error('[API] Delete history item failed:', err);
    res.status(500).json({ error: 'Failed to delete history item', details: err.message });
  }
});

app.get('/api/history', authenticateToken, async (req: any, res) => {
  try {
    const userAnalyses = await getAnalysesByUserId(req.user.id);
    
    const historyPromises = userAnalyses.map(async (a: any) => {
      const resume = await getResumeById(a.resumeId);
      return {
        id: a.id,
        resumeId: a.resumeId,
        fileName: resume ? resume.fileName : 'Deleted Resume',
        atsScore: a.atsScore,
        analyzedAt: a.analyzedAt
      };
    });

    const history = await Promise.all(historyPromises);
    
    // Sort by most recent
    res.json(history.sort((a: any, b: any) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime()));
  } catch (err: any) {
    console.error('[API] Get history failed:', err);
    res.status(500).json({ error: 'Failed to retrieve analysis history', details: err.message });
  }
});

/* ==========================================================================
   ADMIN PANEL ENDPOINTS
   ========================================================================== */

app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const allUsers = await getUsers();
    const allResumes = await getResumes();
    const allAnalyses = await getAnalyses();
    
    const totalUsers = allUsers.length;
    const totalResumes = allResumes.length;
    const totalAnalyses = allAnalyses.length;
    
    const averageAtsScore = totalAnalyses > 0
      ? Math.round(allAnalyses.reduce((sum: number, a: any) => sum + a.atsScore, 0) / totalAnalyses)
      : 0;

    const atsDistribution = { green: 0, yellow: 0, red: 0 };
    allAnalyses.forEach((a: any) => {
      if (a.atsScore >= 80) atsDistribution.green++;
      else if (a.atsScore >= 50) atsDistribution.yellow++;
      else atsDistribution.red++;
    });

    // Calculate missing skill frequency
    const skillCounts: Record<string, number> = {};
    allAnalyses.forEach((a: any) => {
      if (Array.isArray(a.missingSkills)) {
        a.missingSkills.forEach((skill: string) => {
          skillCounts[skill] = (skillCounts[skill] || 0) + 1;
        });
      }
    });

    const skillFrequency = Object.entries(skillCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    res.json({
      totalUsers,
      totalResumes,
      totalAnalyses,
      averageAtsScore,
      atsDistribution,
      skillFrequency
    });
  } catch (err: any) {
    console.error('[API] Admin stats failed:', err);
    res.status(500).json({ error: 'Failed to gather system statistics', details: err.message });
  }
});

app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const allUsers = await getUsers();
    const safeUsers = allUsers.map((u: any) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      createdAt: u.createdAt
    }));
    res.json(safeUsers);
  } catch (err: any) {
    console.error('[API] Admin get users failed:', err);
    res.status(500).json({ error: 'Failed to retrieve user directory', details: err.message });
  }
});

app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req: any, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ error: 'Action denied: You cannot delete your own admin account' });
    }

    const user = await getUserById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await deleteUser(id);
    res.json({ message: 'User and all associated data deleted successfully' });
  } catch (err: any) {
    console.error('[API] Admin delete user failed:', err);
    res.status(500).json({ error: 'Failed to delete user account', details: err.message });
  }
});

app.get('/api/admin/resumes', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const allResumes = await getResumes();
    const allUsers = await getUsers();
    
    const resumesWithUser = allResumes.map((r: any) => {
      const user = allUsers.find((u: any) => u.id === r.userId);
      return {
        ...r,
        userName: user ? user.name : 'Deleted User',
        userEmail: user ? user.email : 'Deleted Email'
      };
    });
    
    res.json(resumesWithUser);
  } catch (err: any) {
    console.error('[API] Admin get resumes failed:', err);
    res.status(500).json({ error: 'Failed to retrieve resume catalogue', details: err.message });
  }
});

/* ==========================================================================
   VITE DEV SERVER & PRODUCTION ASSET SERVING
   ========================================================================== */

async function startServer() {
  try {
    // 1. Initialize DB pool/fallbacks
    await initDatabase();

    // 2. Setup dev server middleware or prod static route
    if (process.env.NODE_ENV !== 'production') {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      console.log('[SYS] Vite development middleware mounted.');
    } else {
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
      console.log('[SYS] Production static asset routing active.');
    }

    // 3. Bind server to PORT
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[SYS] Server running securely at http://0.0.0.0:${PORT}`);
    });
  } catch (startupErr: any) {
    console.error('[SYS] Critical failure during server bootstrap:', startupErr);
    process.exit(1);
  }
}

startServer();
