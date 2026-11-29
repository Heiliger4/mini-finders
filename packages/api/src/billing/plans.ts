export type PlanId = "free" | "basic" | "pro" | "premium";

export type PlanFeatures = {
  chat: boolean;
  chatPerDay: number;
  chatHistoryLimit: number;
  saves: boolean;
  saveLimit: number;
  applications: boolean;
  trackerLimit: number;
  professors: boolean;
  professorLimit: number;
  aiArticles: boolean;
  aiImages: boolean;
  resumeChat: boolean;
  ownApiChat: boolean;
};

export const PLAN_FEATURES: Record<PlanId, PlanFeatures> = {
  free: {
    chat: true,
    chatPerDay: 15,
    chatHistoryLimit: 4,
    saves: true,
    saveLimit: 8,
    applications: true,
    trackerLimit: 5,
    professors: true,
    professorLimit: 3,
    aiArticles: false,
    aiImages: false,
    resumeChat: false,
    ownApiChat: false,
  },
  basic: {
    chat: true,
    chatPerDay: 60,
    chatHistoryLimit: 20,
    saves: true,
    saveLimit: 40,
    applications: true,
    trackerLimit: 20,
    professors: true,
    professorLimit: 15,
    aiArticles: true,
    aiImages: false,
    resumeChat: false,
    ownApiChat: false,
  },
  pro: {
    chat: true,
    chatPerDay: 300,
    chatHistoryLimit: 100,
    saves: true,
    saveLimit: 200,
    applications: true,
    trackerLimit: 100,
    professors: true,
    professorLimit: 60,
    aiArticles: true,
    aiImages: true,
    resumeChat: true,
    ownApiChat: true,
  },
  premium: {
    chat: true,
    chatPerDay: 10_000,
    chatHistoryLimit: 10_000,
    saves: true,
    saveLimit: 10_000,
    applications: true,
    trackerLimit: 10_000,
    professors: true,
    professorLimit: 10_000,
    aiArticles: true,
    aiImages: true,
    resumeChat: true,
    ownApiChat: true,
  },
};

export const FREE_PLAN = {
  id: "free" as const,
  name: "Free",
  tagline: "Explore and start tracking",
  usd: 0,
  etb: 0,
  features: [
    `${PLAN_FEATURES.free.chatPerDay} advisor chats / day`,
    `${PLAN_FEATURES.free.saveLimit} saved scholarships`,
    `${PLAN_FEATURES.free.trackerLimit} tracked applications`,
    `${PLAN_FEATURES.free.professorLimit} professor contacts`,
    "Live catalogue with official apply links",
    "Filters, deadline colours, and share",
    "Guides, creators, and a dashboard",
  ],
};

export const PLANS = [
  {
    id: "basic" as const,
    name: "Basic",
    tagline: "Start tracking and chatting",
    usd: 20,
    etb: 2499,
    polarEnv: "POLAR_BASIC_PRODUCT_ID",
    features: [
      "AI advisor, 60 chats / day",
      "40 saved scholarships",
      "20 tracked applications",
      "15 professor contacts",
      "AI-written scholarship articles",
      "Deadline colours and share",
      "Follow creators and read guides",
    ],
  },
  {
    id: "pro" as const,
    name: "Pro",
    tagline: "For serious applicants",
    usd: 50,
    etb: 6499,
    polarEnv: "POLAR_PRO_PRODUCT_ID",
    features: [
      "300 AI chats / day plus resume upload",
      "200 saved scholarships",
      "100 tracked applications",
      "60 professor contacts",
      "AI articles and cover images",
      "Resume-aware advisor",
      "Optional personal OpenRouter key for chat",
      "Priority place in generation queues",
    ],
  },
  {
    id: "premium" as const,
    name: "Premium",
    tagline: "Everything, uncapped",
    usd: 100,
    etb: 12999,
    polarEnv: "POLAR_PREMIUM_PRODUCT_ID",
    features: [
      "Unlimited advisor plus resume chat",
      "Unlimited saves, tracker, and professors",
      "Priority article and image generation",
      "Early access to new applicant tools",
      "Highest daily chat ceiling",
      "Everything in Pro, uncapped",
      "Optional personal OpenRouter key for chat",
    ],
  },
];
