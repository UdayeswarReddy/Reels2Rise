// server.js
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { REELS_DATA } from './data/reelsData.js';
import { PERSONAS_DATA } from './data/personasData.js';
import { RecommendationEngine } from './services/recommendationEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = process.env.PORT || 3000;

const engine = new RecommendationEngine();

let activePersonaId = 'blank_student';
let activeInteractions = [];

function loadPersona(personaId) {
  const persona = PERSONAS_DATA[personaId] || PERSONAS_DATA.blank_student;
  activePersonaId = persona.id;
  activeInteractions = JSON.parse(JSON.stringify(persona.history || []));
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + req.headers.host);
  const pathname = url.pathname;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 1. GET /api/init
  if (pathname === '/api/init' && req.method === 'GET') {
    const profile = engine.computeLearnerProfile(activeInteractions);
    const recommendations = engine.getRecommendations(profile);
    const casualReels = REELS_DATA.filter(r => r.type === 'casual');

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'success',
      activePersona: PERSONAS_DATA[activePersonaId],
      personas: PERSONAS_DATA,
      casualReels,
      techRecommendations: recommendations,
      profile,
      interactions: activeInteractions
    }));
    return;
  }

  // 2. POST /api/interact
  if (pathname === '/api/interact' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const { reelId, dwellSeconds = 10, rewatchCount = 0, isLiked = false, isSaved = false, isShared = false, feedbackTag = null } = payload;

        const existingIdx = activeInteractions.findIndex(i => i.reelId === reelId);
        if (existingIdx >= 0) {
          activeInteractions[existingIdx] = {
            reelId,
            dwellSeconds: (activeInteractions[existingIdx].dwellSeconds || 0) + dwellSeconds,
            rewatchCount: Math.max(activeInteractions[existingIdx].rewatchCount || 0, rewatchCount),
            isLiked: isLiked || activeInteractions[existingIdx].isLiked,
            isSaved: isSaved || activeInteractions[existingIdx].isSaved,
            isShared: isShared || activeInteractions[existingIdx].isShared,
            feedbackTag: feedbackTag || activeInteractions[existingIdx].feedbackTag
          };
        } else {
          activeInteractions.push({
            reelId,
            dwellSeconds,
            rewatchCount,
            isLiked,
            isSaved,
            isShared,
            feedbackTag
          });
        }

        const profile = engine.computeLearnerProfile(activeInteractions);
        const recommendations = engine.getRecommendations(profile);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          profile,
          recommendations,
          interactionsCount: activeInteractions.length
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 3. POST /api/switch-persona
  if (pathname === '/api/switch-persona' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { personaId } = JSON.parse(body || '{}');
        loadPersona(personaId);

        const profile = engine.computeLearnerProfile(activeInteractions);
        const recommendations = engine.getRecommendations(profile);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          activePersona: PERSONAS_DATA[activePersonaId],
          profile,
          recommendations,
          interactions: activeInteractions
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 4. POST /api/ai-chat
  if (pathname === '/api/ai-chat' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { reelId, prompt, mode = 'eli5' } = JSON.parse(body || '{}');
        const reel = REELS_DATA.find(r => r.id === reelId);

        let answer = '';
        if (reel) {
          const domain = reel.cognitiveProfile?.primaryDomain || 'Technology';
          const concepts = (reel.cognitiveProfile?.underlyingConcepts || []).join(', ');

          if (mode === 'eli5') {
            answer = "💡 **ELI5 Breakdown for \"" + reel.title + "\"**:\n\n" +
              "Think of it like this: " + reel.transcript.slice(0, 150) + "...\n\n" +
              "Behind the scenes, instead of magic, this relies on **" + concepts + "**! " +
              "The cool part is that what seems like casual entertainment is actually the exact same math used in professional **" + domain + "**!";
          } else if (mode === 'project_idea') {
            answer = "🚀 **Turn this Reel into a Portfolio Project**:\n\n" +
              "1. **Level 1 (Tonight - 30 mins)**: Run our interactive micro-challenge below to test the core formula.\n" +
              "2. **Level 2 (Weekend Project)**: Build a lightweight prototype in Python or JavaScript using Three.js/WebGL.\n" +
              "3. **Level 3 (Resume Showcase)**: Deploy it on GitHub and write a 2-paragraph post explaining how you optimized the math algorithm!";
          } else {
            answer = "🔍 **Deep Technical Dive**:\n\n" +
              "This concept builds on " + concepts + ". When executed in hardware or software, it achieves high performance by computing simultaneous parallel vector operations across GPU SIMD execution units.";
          }
        } else {
          answer = "I am your ReelMind AI Learning Coach. Ask me anything about how this video connects to coding, hardware, physics, or career skills!";
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'success', answer }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // --- STATIC ASSETS ---
  let filePath = path.join(__dirname, 'public', pathname === '/' ? 'index.html' : pathname);
  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'text/plain';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        fs.readFile(path.join(__dirname, 'public', 'index.html'), (err2, indexContent) => {
          if (err2) {
            res.writeHead(404);
            res.end('File Not Found');
          } else {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(indexContent);
          }
        });
      } else {
        res.writeHead(500);
        res.end('Server Error: ' + err.code);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

server.listen(PORT, () => {
  console.log('🚀 ReelMind AI Server running on http://localhost:' + PORT);
});
