let currentFeedMode = 'casual';
let activeReelIndex = 0;
let casualReels = [];
let techRecommendations = [];
let activePersonas = {};
let activePersona = null;
let currentProfile = null;
let radarChart = null;

let reelStartTime = Date.now();
let currentReelLoops = 0;
let isCurrentLiked = false;
let isCurrentSaved = false;

const audioCtx = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) ? new (window.AudioContext || window.webkitAudioContext)() : null;

function playSound(type) {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    if (type === 'like') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'switch') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'complete') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch (e) {}
}

async function initApp() {
  try {
    const res = await fetch('/api/init');
    const data = await res.json();

    casualReels = data.casualReels || [];
    techRecommendations = data.techRecommendations || [];
    activePersonas = data.personas || {};
    activePersona = data.activePersona || null;
    currentProfile = data.profile || null;

    document.getElementById('casual-count').innerText = casualReels.length;
    document.getElementById('recs-count').innerText = techRecommendations.length;

    renderPersonaButtons();
    initRadarChart(currentProfile);
    updateDashboardUI(currentProfile, techRecommendations);
    loadReel(0);

    setupEventListeners();
    setupCanvasAnimation();
    logThoughtStream('[REELS2RISE READY] Monitoring contextual curiosity signals & filtering out shallow hype.');
  } catch (err) {
    console.error('Initialization error:', err);
  }
}

function renderPersonaButtons() {
  const container = document.getElementById('persona-btn-container');
  container.innerHTML = '';

  const personaKeys = ['trap_scenario', 'ai_ml_student', 'hardware_embedded_student', 'blank_student'];
  const labels = {
    trap_scenario: '🎯 Built-In Trap Test',
    ai_ml_student: '🧠 AI / ML Track',
    hardware_embedded_student: '🔬 Hardware Track',
    blank_student: '✨ Live Session'
  };

  personaKeys.forEach(key => {
    const p = activePersonas[key];
    if (!p) return;

    const btn = document.createElement('button');
    const isActive = activePersona && activePersona.id === key;
    btn.className = 'px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ' + (
      isActive 
        ? 'bg-gradient-to-r from-emerald-500 to-cyan-600 text-white shadow-md shadow-emerald-500/20' 
        : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700'
    );
    btn.innerHTML = labels[key] || p.name;
    btn.onclick = () => switchPersona(key);
    container.appendChild(btn);
  });
}

async function switchPersona(personaId) {
  playSound('switch');
  logThoughtStream('[SCENARIO SWITCH] Loading test scenario: ' + personaId + '...');
  
  try {
    const res = await fetch('/api/switch-persona', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ personaId })
    });
    const data = await res.json();

    activePersona = data.activePersona;
    currentProfile = data.profile;
    techRecommendations = data.recommendations;

    renderPersonaButtons();
    updateRadarChart(currentProfile);
    updateDashboardUI(currentProfile, techRecommendations);

    if (activePersona.reels2RiseInference) {
      logThoughtStream('[INFERRED INTEREST] ' + activePersona.reels2RiseInference.inferredInterest);
      logThoughtStream('[ANTI-HYPE ACTION] ' + activePersona.reels2RiseInference.action);
    }

    if (window.confetti) {
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.2 } });
    }
  } catch (err) {
    console.error('Error switching scenario:', err);
  }
}

function getCurrentFeedList() {
  return currentFeedMode === 'casual' ? casualReels : techRecommendations;
}

function loadReel(index) {
  const feed = getCurrentFeedList();
  if (feed.length === 0) return;

  if (index < 0) index = feed.length - 1;
  if (index >= feed.length) index = 0;

  activeReelIndex = index;
  const reel = feed[activeReelIndex];

  reelStartTime = Date.now();
  currentReelLoops = 0;
  isCurrentLiked = false;
  isCurrentSaved = false;

  document.getElementById('reel-type-pill').innerText = reel.type === 'tech_recommendation' ? 'Tech Rec' : 'Student Feed';
  document.getElementById('reel-type-pill').className = 'font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full font-bold backdrop-blur-md ' + (
    reel.type === 'tech_recommendation' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
  );
  
  document.getElementById('reel-category-pill').innerText = reel.category;
  document.getElementById('reel-loop-count').innerText = currentReelLoops;
  
  document.getElementById('creator-avatar').src = reel.creatorAvatar;
  document.getElementById('creator-name').innerHTML = reel.creator + ' <i class="fa-solid fa-circle-check text-cyan-400 text-[10px]"></i>';
  document.getElementById('reel-title').innerText = reel.title;
  document.getElementById('reel-caption').innerText = reel.caption;
  document.getElementById('like-count').innerText = reel.likes;

  document.getElementById('like-icon').className = 'fa-solid fa-heart text-base text-slate-300';
  document.getElementById('save-icon').className = 'fa-solid fa-bookmark text-base text-slate-300';

  // Toggle Official Output Banner
  const bridgeBanner = document.getElementById('rec-bridge-banner');
  if (reel.requiredOutput) {
    bridgeBanner.classList.remove('hidden');
    document.getElementById('rec-category-badge').innerText = 'CATEGORY: ' + reel.requiredOutput.category;
    document.getElementById('rec-interest-text').innerText = reel.requiredOutput.interestDetected;
    document.getElementById('rec-why-text').innerText = reel.requiredOutput.whyRecommendation;
  } else {
    bridgeBanner.classList.add('hidden');
  }

  const challengeBtn = document.getElementById('reel-challenge-btn');
  if (reel.miniChallenge) {
    challengeBtn.classList.remove('hidden');
  } else {
    challengeBtn.classList.add('hidden');
  }

  setCanvasVisualStyle(reel.visualStyle);
  logThoughtStream('[VIEWING] #' + (activeReelIndex + 1) + ': "' + reel.title.slice(0, 32) + '..." (' + reel.category + ')');
}

function handleReelTransition(next = true) {
  const dwellSec = Math.round((Date.now() - reelStartTime) / 1000);
  const feed = getCurrentFeedList();
  const prevReel = feed[activeReelIndex];

  if (prevReel && dwellSec > 1) {
    recordInteraction({
      reelId: prevReel.id,
      dwellSeconds: dwellSec,
      rewatchCount: currentReelLoops,
      isLiked: isCurrentLiked,
      isSaved: isCurrentSaved
    });
  }

  playSound('switch');
  loadReel(activeReelIndex + (next ? 1 : -1));
}

async function recordInteraction(payload) {
  try {
    const res = await fetch('/api/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    currentProfile = data.profile;
    techRecommendations = data.recommendations;
    document.getElementById('recs-count').innerText = techRecommendations.length;

    updateRadarChart(currentProfile);
    updateDashboardUI(currentProfile, techRecommendations);
  } catch (err) {
    console.error('Error logging interaction:', err);
  }
}

function triggerHeartBurst() {
  const container = document.getElementById('heart-burst-container');
  const heart = document.createElement('div');
  heart.className = 'heart-burst text-pink-500 text-6xl drop-shadow-[0_0_20px_rgba(236,72,153,0.8)]';
  heart.innerHTML = '<i class="fa-solid fa-heart"></i>';
  container.appendChild(heart);
  setTimeout(() => heart.remove(), 600);
}

function initRadarChart(profile) {
  const ctx = document.getElementById('curiosity-radar-chart').getContext('2d');
  
  const labels = profile?.categories?.map(c => c.label) || [
    'Java', 'DSA', 'HLD', 'AI', 'Cybersecurity', 'Cloud', 'Hardware', 'Career'
  ];
  
  const values = profile?.categories?.map(c => (profile.interestScores[c.key] || 0.1) * 100) || [10, 10, 10, 10, 10, 10, 10, 10];

  radarChart = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Curiosity Score',
        data: values,
        backgroundColor: 'rgba(16, 185, 129, 0.25)',
        borderColor: '#10b981',
        borderWidth: 2,
        pointBackgroundColor: '#06b6d4',
        pointBorderColor: '#fff',
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
          grid: { color: 'rgba(255, 255, 255, 0.08)' },
          pointLabels: {
            color: '#94a3b8',
            font: { size: 9, family: '"Plus Jakarta Sans", sans-serif', weight: '600' }
          },
          ticks: { display: false, min: 0, max: 100 }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

function updateRadarChart(profile) {
  if (!radarChart || !profile) return;
  const values = profile.categories.map(c => Math.round((profile.interestScores[c.key] || 0.05) * 100));
  radarChart.data.datasets[0].data = values;
  radarChart.update();
}

function updateDashboardUI(profile, recs) {
  if (!profile) return;

  document.getElementById('metric-conversion-rate').innerText = profile.scrollConversionRate + '%';
  document.getElementById('metric-conversion-bar').style.width = profile.scrollConversionRate + '%';

  document.getElementById('metric-learning-time').innerText = profile.learningYieldMinutes;
  document.getElementById('metric-total-time').innerText = profile.totalWatchMinutes;

  if (profile.topDomain) {
    document.getElementById('metric-dominant-superpower').innerText = profile.topDomain.label;
    document.getElementById('metric-secondary-superpower').innerText = 'Secondary: ' + (profile.secondaryDomain?.label || 'Emerging');
  }

  renderRecommendationCards(recs);
}

// Render Exact Required Output Schema Cards
function renderRecommendationCards(recs) {
  const container = document.getElementById('recommendation-cards-container');
  container.innerHTML = '';

  (recs || []).slice(0, 4).forEach((rec) => {
    const card = document.createElement('div');
    card.className = 'rec-card bg-slate-950/70 p-4 rounded-2xl border border-slate-800 hover:border-emerald-500/40 flex flex-col justify-between cursor-pointer space-y-3';
    
    const out = rec.officialOutput || {};

    card.innerHTML = 
      '<div>' +
        '<div class="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-800">' +
          '<span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">' +
            'CATEGORY: ' + (out.category || rec.category) +
          '</span>' +
          '<div class="flex items-center gap-1 text-[10px] font-mono">' +
            '<span class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">' + (out.difficulty || 'Intermediate') + '</span>' +
            '<span class="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold border border-emerald-500/40">Confidence: ' + (out.confidence || 'High') + '</span>' +
          '</div>' +
        '</div>' +
        
        '<h4 class="text-xs font-extrabold text-white mb-1.5 line-clamp-1">' +
          '<i class="fa-solid fa-play text-emerald-400 mr-1.5 text-[10px]"></i>' + rec.title +
        '</h4>' +
        
        '<div class="space-y-1 text-[11px] font-mono bg-black/40 p-2.5 rounded-xl border border-slate-800/80">' +
          '<div><strong class="text-emerald-400">INTEREST:</strong> <span class="text-slate-200">' + (out.interestDetected || 'Software Engineering') + '</span></div>' +
          '<div><strong class="text-cyan-400">WHY THIS:</strong> <span class="text-slate-300">' + (out.whyRecommendation || 'Bridges curiosity into structured learning.') + '</span></div>' +
          '<div class="text-[10px] text-slate-400 truncate"><strong class="text-amber-400">EVIDENCE:</strong> ' + (out.whyEvidence || 'Rewatch dwell pattern.') + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="flex items-center justify-between pt-2 border-t border-slate-800/80">' +
        '<span class="text-[10px] font-mono text-emerald-400">' +
          '<i class="fa-solid fa-sparkles mr-1"></i>' + (rec.cognitiveProfile?.skillSpark || 'Tech Skill') +
        '</span>' +
        '<button class="jump-to-rec-btn text-xs px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-black font-bold transition-all">' +
          'Watch &rarr;' +
        '</button>' +
      '</div>';

    card.querySelector('.jump-to-rec-btn').onclick = () => {
      currentFeedMode = 'tech_recommendation';
      document.getElementById('tab-tech-recs').click();
      const recIdx = techRecommendations.findIndex(r => r.id === rec.id);
      loadReel(recIdx >= 0 ? recIdx : 0);
    };

    container.appendChild(card);
  });
}

function logThoughtStream(message) {
  const container = document.getElementById('agent-thought-stream');
  const line = document.createElement('div');
  
  if (message.startsWith('[REELS2RISE')) {
    line.className = 'text-emerald-400 font-semibold';
  } else if (message.startsWith('[INFERRED')) {
    line.className = 'text-cyan-300 font-semibold';
  } else if (message.startsWith('[ANTI-HYPE')) {
    line.className = 'text-amber-300 font-semibold';
  } else {
    line.className = 'text-slate-300';
  }

  line.innerText = new Date().toLocaleTimeString() + ' ' + message;
  container.appendChild(line);
  container.scrollTop = container.scrollHeight;
}

let activeVisualStyle = 'pixel_circuit';

function setCanvasVisualStyle(style) {
  activeVisualStyle = style || 'pixel_circuit';
}

function setupCanvasAnimation() {
  const canvas = document.getElementById('reel-canvas');
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = canvas.parentElement.clientWidth || 400;
    canvas.height = canvas.parentElement.clientHeight || 700;
  }
  resize();
  window.addEventListener('resize', resize);

  let frame = 0;

  function render() {
    frame++;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, w, h);

    if (activeVisualStyle === 'pixel_circuit' || activeVisualStyle === 'alu_breadboard') {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
      for (let x = 30; x < w; x += 40) {
        for (let y = 50; y < h; y += 40) {
          ctx.fillRect(x, y, 6, 6);
        }
      }
      const pulseX = (frame * 4) % w;
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.4);
      ctx.lineTo(w, h * 0.4);
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(pulseX - 15, h * 0.4 - 15, 30, 30);

    } else if (activeVisualStyle === 'fluid_neon' || activeVisualStyle === 'shader_waves') {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, h * 0.5);
        for (let x = 0; x < w; x += 10) {
          const y = h * 0.5 + Math.sin(x * 0.015 + frame * 0.03 + i) * 60 * Math.sin(frame * 0.02 + i * 0.5);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fillStyle = 'rgba(' + (i * 40 + 20) + ', ' + (180 - i * 30) + ', 240, ' + (0.25 - i * 0.04) + ')';
        ctx.fill();
      }

    } else if (activeVisualStyle === 'market_matrix') {
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1.5;
      for (let bar = 0; bar < 20; bar++) {
        const bx = bar * 20 + 20;
        const bh = Math.abs(Math.sin(frame * 0.05 + bar)) * 80 + 20;
        ctx.fillStyle = bar % 2 === 0 ? '#10b981' : '#ef4444';
        ctx.fillRect(bx, h * 0.5 - bh * 0.5, 12, bh);
      }

    } else if (activeVisualStyle === 'diffusion_latents') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(0.5, '#065f46');
      grad.addColorStop(1, '#064e3b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let s = 0; s < 35; s++) {
        const sx = (s * 97) % w;
        const sy = (s * 83 + frame * 0.5) % h;
        ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.abs(Math.sin(frame * 0.03 + s)) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 3) + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

    } else {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      const zoom = (frame * 2) % 100;
      for (let r = 10; r < 300; r += 50) {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, (r + zoom) % 300, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const feed = getCurrentFeedList();
    const reel = feed[activeReelIndex];
    if (reel) {
      const elapsed = ((Date.now() - reelStartTime) / 1000) % reel.duration;
      const pct = (elapsed / reel.duration) * 100;
      document.getElementById('video-progress').style.width = pct + '%';

      const totalElapsed = (Date.now() - reelStartTime) / 1000;
      const loops = Math.floor(totalElapsed / reel.duration);
      if (loops > currentReelLoops) {
        currentReelLoops = loops;
        document.getElementById('reel-loop-count').innerText = currentReelLoops;
        logThoughtStream('[LOOP DETECTED] Reel #' + (activeReelIndex + 1) + ' looped ' + currentReelLoops + 'x. Latent curiosity multiplier boosted!');
      }
    }

    requestAnimationFrame(render);
  }

  render();
}

function setupEventListeners() {
  document.getElementById('tab-for-you').onclick = () => {
    currentFeedMode = 'casual';
    document.getElementById('tab-for-you').className = 'flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md';
    document.getElementById('tab-tech-recs').className = 'flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all';
    loadReel(0);
  };

  document.getElementById('tab-tech-recs').onclick = () => {
    currentFeedMode = 'tech_recommendation';
    document.getElementById('tab-tech-recs').className = 'flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md';
    document.getElementById('tab-for-you').className = 'flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all';
    loadReel(0);
  };

  document.getElementById('next-reel-btn').onclick = () => handleReelTransition(true);
  document.getElementById('prev-reel-btn').onclick = () => handleReelTransition(false);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') handleReelTransition(true);
    if (e.key === 'ArrowUp') handleReelTransition(false);
  });

  document.getElementById('reel-like-btn').onclick = () => {
    isCurrentLiked = !isCurrentLiked;
    playSound('like');
    triggerHeartBurst();

    document.getElementById('like-icon').className = isCurrentLiked 
      ? 'fa-solid fa-heart text-base text-pink-500' 
      : 'fa-solid fa-heart text-base text-slate-300';

    logThoughtStream('[EXPLICIT LIKE] Liked reel #' + (activeReelIndex + 1) + '. Updating cognitive interest vector...');
    
    const feed = getCurrentFeedList();
    const reel = feed[activeReelIndex];
    recordInteraction({
      reelId: reel.id,
      dwellSeconds: 15,
      rewatchCount: currentReelLoops,
      isLiked: true
    });
  };

  document.getElementById('reel-save-btn').onclick = () => {
    isCurrentSaved = !isCurrentSaved;
    playSound('switch');
    document.getElementById('save-icon').className = isCurrentSaved 
      ? 'fa-solid fa-bookmark text-base text-amber-400' 
      : 'fa-solid fa-bookmark text-base text-slate-300';
    
    logThoughtStream('[BOOKMARK SAVED] Saved to student learning repository.');
  };

  document.querySelectorAll('.feedback-chip').forEach(btn => {
    btn.onclick = () => {
      const tag = btn.getAttribute('data-feedback');
      playSound('complete');
      logThoughtStream('[FEEDBACK SIGNAL] Student marked: "' + tag + '"');
      
      const feed = getCurrentFeedList();
      const reel = feed[activeReelIndex];
      recordInteraction({
        reelId: reel.id,
        dwellSeconds: 20,
        rewatchCount: currentReelLoops,
        feedbackTag: tag
      });
    };
  });

  document.getElementById('reset-session-btn').onclick = () => {
    switchPersona('blank_student');
  };

  // Trap Modal
  const trapModal = document.getElementById('trap-modal');
  document.getElementById('toggle-trap-modal-btn').onclick = () => { trapModal.classList.remove('hidden'); trapModal.classList.add('flex'); };
  document.getElementById('close-trap-btn').onclick = () => { trapModal.classList.add('hidden'); trapModal.classList.remove('flex'); };
  document.getElementById('test-trap-now-btn').onclick = () => {
    trapModal.classList.add('hidden');
    trapModal.classList.remove('flex');
    switchPersona('trap_scenario');
  };

  setupChallengeModal();
  setupAICoach();
}

function setupChallengeModal() {
  const modal = document.getElementById('challenge-modal');
  const openBtn = document.getElementById('reel-challenge-btn');
  const closeBtn = document.getElementById('close-challenge-btn');
  const completeBtn = document.getElementById('complete-challenge-btn');

  openBtn.onclick = () => {
    const feed = getCurrentFeedList();
    const reel = feed[activeReelIndex];
    if (!reel || !reel.miniChallenge) return;

    document.getElementById('challenge-modal-title').innerText = reel.miniChallenge.title;
    document.getElementById('challenge-modal-prompt').innerText = reel.miniChallenge.prompt;
    document.getElementById('challenge-hint').innerText = '💡 ' + reel.miniChallenge.hint;

    const sandbox = document.getElementById('challenge-sandbox-container');
    sandbox.innerHTML = 
      '<div class="space-y-3 font-mono text-xs">' +
        '<div class="bg-slate-950 p-3 rounded-xl border border-slate-800 text-emerald-300">' +
          reel.miniChallenge.defaultCode.replace(/\n/g, '<br>') +
        '</div>' +
        '<div class="flex items-center gap-3">' +
          '<label class="text-slate-400">Parameter Value:</label>' +
          '<input type="range" min="1" max="100" value="45" id="challenge-slider" class="flex-1 accent-emerald-500 cursor-pointer">' +
          '<span id="slider-val" class="text-emerald-400 font-bold">4.5</span>' +
        '</div>' +
      '</div>';

    const slider = document.getElementById('challenge-slider');
    slider.oninput = () => {
      document.getElementById('slider-val').innerText = (slider.value / 10).toFixed(1);
    };

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };

  closeBtn.onclick = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); };

  completeBtn.onclick = () => {
    playSound('complete');
    if (window.confetti) confetti({ particleCount: 70, spread: 80 });
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    logThoughtStream('[CHALLENGE SOLVED] Micro-challenge verified! Knowledge points awarded (+50 XP).');
  };
}

function setupAICoach() {
  const drawer = document.getElementById('ai-coach-drawer');
  const openBtn = document.getElementById('reel-coach-btn');
  const closeBtn = document.getElementById('close-coach-btn');
  const sendBtn = document.getElementById('coach-send-btn');
  const input = document.getElementById('coach-user-input');

  let activeMode = 'eli5';

  openBtn.onclick = () => {
    drawer.classList.remove('hidden');
    drawer.classList.add('flex');
    requestCoaching(activeMode);
  };

  closeBtn.onclick = () => {
    drawer.classList.add('hidden');
    drawer.classList.remove('flex');
  };

  const setMode = (mode) => {
    activeMode = mode;
    ['eli5', 'project', 'tech'].forEach(m => {
      const b = document.getElementById('coach-mode-' + m);
      if (m === mode) {
        b.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg bg-emerald-500 text-black shadow-md';
      } else {
        b.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg bg-slate-800 text-slate-300 hover:text-white';
      }
    });
    requestCoaching(mode);
  };

  document.getElementById('coach-mode-eli5').onclick = () => setMode('eli5');
  document.getElementById('coach-mode-project').onclick = () => setMode('project_idea');
  document.getElementById('coach-mode-tech').onclick = () => setMode('tech_dive');

  sendBtn.onclick = () => {
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    requestCoaching('custom', q);
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendBtn.click();
  });
}

async function requestCoaching(mode, customPrompt = '') {
  const box = document.getElementById('coach-response-box');
  box.innerHTML = '<div class="text-emerald-400 animate-pulse"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Reels2Rise AI Coach analyzing concept...</div>';

  const feed = getCurrentFeedList();
  const reel = feed[activeReelIndex];

  try {
    const res = await fetch('/api/ai-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reelId: reel?.id,
        mode,
        prompt: customPrompt
      })
    });
    const data = await res.json();
    box.innerHTML = data.answer.replace(/\n/g, '<br>');
  } catch (err) {
    box.innerText = 'Unable to connect to AI Coach.';
  }
}

window.addEventListener('DOMContentLoaded', initApp);
