import { REELS_DATA } from '../data/reelsData.js';

export class RecommendationEngine {
  constructor() {
    // Official categories specified: AI / DSA / Java / HLD / Cybersecurity / Cloud / Hardware / Career / Other
    this.categories = [
      { key: 'Java', label: 'Java & JVM Internals', color: '#f59e0b' },
      { key: 'DSA', label: 'DSA & Algorithms', color: '#10b981' },
      { key: 'HLD', label: 'HLD (High-Level Design)', color: '#06b6d4' },
      { key: 'AI', label: 'AI & Neural Models', color: '#ec4899' },
      { key: 'Cybersecurity', label: 'Cybersecurity & Systems', color: '#ef4444' },
      { key: 'Cloud', label: 'Cloud & DevOps (K8s)', color: '#38bdf8' },
      { key: 'Hardware', label: 'Hardware & Silicon', color: '#8b5cf6' },
      { key: 'Career', label: 'Career & Engineering', color: '#6366f1' },
      { key: 'Other', label: 'Creative Tech & Shaders', color: '#14b8a6' }
    ];
  }

  computeLearnerProfile(interactions = []) {
    const interestScores = {};
    this.categories.forEach(c => {
      interestScores[c.key] = 0.05;
    });

    let totalWatchSeconds = 0;
    let totalLearningYieldSeconds = 0;
    const bridgeJourneys = [];

    interactions.forEach(interaction => {
      const reel = REELS_DATA.find(r => r.id === interaction.reelId);
      if (!reel) return;

      const dwell = interaction.dwellSeconds || 0;
      const rewatch = interaction.rewatchCount || 0;
      const isLiked = interaction.isLiked || false;
      const isSaved = interaction.isSaved || false;
      const isShared = interaction.isShared || false;

      totalWatchSeconds += dwell;

      const duration = reel.duration || 30;
      const completionRatio = Math.min(dwell / duration, 3.0);
      
      let interactionWeight = completionRatio * 1.5;
      if (rewatch > 0) interactionWeight += rewatch * 2.2;
      if (isLiked) interactionWeight += 2.5;
      if (isSaved) interactionWeight += 4.0;
      if (isShared) interactionWeight += 3.0;

      if (dwell < 5 && rewatch === 0 && !isLiked && !isSaved) {
        interactionWeight = -0.5;
      }

      if (reel.type === 'tech_recommendation') {
        totalLearningYieldSeconds += dwell;
      } else {
        totalLearningYieldSeconds += Math.round(dwell * 0.85);
      }

      const latentKeys = reel.cognitiveProfile?.latentInterests || [];
      latentKeys.forEach(k => {
        if (interestScores[k] !== undefined) {
          interestScores[k] = Math.min(interestScores[k] + interactionWeight * 0.25, 1.0);
        }
      });

      if (interactionWeight > 2.0) {
        bridgeJourneys.push({
          casualReelTitle: reel.title,
          casualCategory: reel.category,
          primaryDomain: reel.cognitiveProfile?.primaryDomain,
          underlyingConcepts: reel.cognitiveProfile?.underlyingConcepts || []
        });
      }
    });

    const sortedDomains = Object.entries(interestScores).sort((a, b) => b[1] - a[1]);
    const topCategoryKey = sortedDomains[0] ? sortedDomains[0][0] : 'Java';
    const secondaryCategoryKey = sortedDomains[1] ? sortedDomains[1][0] : 'DSA';

    const cognitiveSummary = this.generateCognitiveSummary(topCategoryKey, secondaryCategoryKey, sortedDomains[0][1], bridgeJourneys);

    return {
      interestScores,
      categories: this.categories,
      topDomain: this.categories.find(c => c.key === topCategoryKey),
      secondaryDomain: this.categories.find(c => c.key === secondaryCategoryKey),
      totalWatchMinutes: (totalWatchSeconds / 60).toFixed(1),
      learningYieldMinutes: (totalLearningYieldSeconds / 60).toFixed(1),
      scrollConversionRate: totalWatchSeconds > 0 ? Math.min(Math.round((totalLearningYieldSeconds / totalWatchSeconds) * 100), 100) : 0,
      totalInteractions: interactions.length,
      cognitiveSummary,
      bridgeJourneys
    };
  }

  generateCognitiveSummary(topKey, secKey, topScore, bridges) {
    const labels = {
      Java: "Java & JVM Memory Architecture",
      DSA: "Data Structures & Algorithmic Optimization",
      HLD: "High-Level Distributed System Design",
      AI: "Artificial Intelligence & Neural Architectures",
      Cybersecurity: "Cybersecurity & Memory Safety",
      Cloud: "Cloud Infrastructure & Container Orchestration",
      Hardware: "Hardware Silicon & Computer Architecture",
      Career: "Software Engineering Career Roadmap",
      Other: "Creative Graphics & Shader Engineering"
    };

    if (topScore < 0.2) {
      return "Agent is analyzing interaction rhythm. Watch, rewatch, or like reels to infer your underlying technology interest vector!";
    }

    return "Reels2Rise inferred a core curiosity for " + labels[topKey] + " (Confidence: " + Math.round(topScore * 100) + "%) and " + labels[secKey] + ". The agent filters out generic hype loops and connects scrolling intent directly to foundational engineering concepts.";
  }

  getRecommendations(profile) {
    const techReels = REELS_DATA.filter(r => r.type === 'tech_recommendation');
    const scoredReels = techReels.map(reel => {
      let matchScore = 0.1;
      const matchingInterests = reel.matchingInterests || [];

      matchingInterests.forEach(catKey => {
        const score = profile.interestScores[catKey] || 0;
        matchScore += score * 1.8;
      });

      if (profile.topDomain && matchingInterests.includes(profile.topDomain.key)) {
        matchScore += 0.8;
      }
      if (profile.secondaryDomain && matchingInterests.includes(profile.secondaryDomain.key)) {
        matchScore += 0.4;
      }

      return {
        ...reel,
        matchScore: parseFloat(matchScore.toFixed(2)),
        matchPercentage: Math.min(Math.round(matchScore * 45), 99),
        // Official Required Output Format
        officialOutput: reel.requiredOutput || {
          currentReelRef: "Active Session Feed",
          interestDetected: reel.cognitiveProfile?.primaryDomain || "Software Engineering",
          whyEvidence: "Observed rewatch and engagement on conceptual mechanics.",
          recommendedTechReel: reel.title,
          category: reel.category,
          whyRecommendation: "Bridges interest into structured micro-learning.",
          difficulty: reel.cognitiveProfile?.complexityLevel || "Intermediate",
          confidence: "High"
        }
      };
    });

    scoredReels.sort((a, b) => b.matchScore - a.matchScore);
    return scoredReels;
  }
}
