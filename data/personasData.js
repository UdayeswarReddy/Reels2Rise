export const PERSONAS_DATA = {
  trap_scenario: {
    id: "trap_scenario",
    name: "🎯 Built-In Trap Test (Official Spec)",
    title: "Official Trap Evaluation Scenario",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=TrapTest",
    tagline: "Watches: Java NullPointer Meme + SWE Lifestyle + Binary Tree Joke + Laptop Comparison",
    history: [
      { reelId: "reel-01", dwellSeconds: 25, rewatchCount: 2, isLiked: true, isSaved: false, feedbackTag: "Java meme relatable" },
      { reelId: "reel-02", dwellSeconds: 35, rewatchCount: 2, isLiked: true, isSaved: true, feedbackTag: "SWE lifestyle" },
      { reelId: "reel-03", dwellSeconds: 30, rewatchCount: 2, isLiked: true, isSaved: false, feedbackTag: "Tree recursion joke" },
      { reelId: "reel-04", dwellSeconds: 40, rewatchCount: 2, isLiked: true, isSaved: true, feedbackTag: "Laptop hardware comparison" }
    ],
    shallowSystemTrap: {
      mistake: "Shallow keyword matcher sees 'Java' and 'laptop' -> Blindly recommends another generic Java meme or spammy hype video: '10 AI tools that will get you a job in 24 hours'.",
      result: "Fails to extract deeper context, provides zero educational value, and traps student in dopamine loop."
    },
    reels2RiseInference: {
      inferredInterest: "Broad Software Engineering & Computing Foundations (Systems, JVM Internals, DSA, HLD)",
      evidence: "Combination of debugging memes, tech lifestyle, algorithmic interview puzzles, and hardware performance demonstrates ambition for professional software engineering.",
      action: "Suppresses generic meme loops & hype bait. Recommends JVM Garbage Collection Memory Internals (Java), Sliding Window DSA (DSA), and High-Level System Design (HLD)."
    }
  },
  ai_ml_student: {
    id: "ai_ml_student",
    name: "🧠 AI & Deep Learning Track",
    title: "AI Research & Generative Models Track",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=AiStudent",
    tagline: "Watches DeepSeek reasoning models, Transformer self-attention & GTA 6 NPC simulation",
    history: [
      { reelId: "reel-06", dwellSeconds: 44, rewatchCount: 2, isLiked: true, isSaved: true, feedbackTag: "Reasoning models" },
      { reelId: "reel-05", dwellSeconds: 38, rewatchCount: 2, isLiked: true, isSaved: true, feedbackTag: "NPC behavior trees" },
      { reelId: "reel-07", dwellSeconds: 28, rewatchCount: 1, isLiked: false, isSaved: false, feedbackTag: null }
    ]
  },
  hardware_embedded_student: {
    id: "hardware_embedded_student",
    name: "🔬 Hardware & Systems Track",
    title: "Silicon & Embedded Systems Track",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=HardwareStudent",
    tagline: "Watches RP2040 microcontroller teardowns, Mac vs ThinkPad benchmarks & Raymarching shaders",
    history: [
      { reelId: "reel-08", dwellSeconds: 32, rewatchCount: 2, isLiked: true, isSaved: true, feedbackTag: "RP2040 PIO state machine" },
      { reelId: "reel-04", dwellSeconds: 40, rewatchCount: 2, isLiked: true, isSaved: true, feedbackTag: "Apple silicon memory bandwidth" },
      { reelId: "reel-07", dwellSeconds: 28, rewatchCount: 1, isLiked: true, isSaved: false, feedbackTag: null }
    ]
  },
  blank_student: {
    id: "blank_student",
    name: "✨ Live Interactive Session",
    title: "Fresh Student Profile",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=FreshStudent",
    tagline: "Starts blank. Scroll, like, rewatch, and watch Reels2Rise infer your interests in real time!",
    history: []
  }
};
