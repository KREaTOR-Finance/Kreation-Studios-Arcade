export type GameStatus = "LIVE" | "SOON";

export type GameCatalogItem = {
  key: string;
  name: string;
  studio: string;
  status: GameStatus;
  short: string;
  hero: string;
  playPath?: string;
  landingPath?: string;
  comingSoonPath?: string;
  icon: string;
  color: string;
  creditCost: string;
};

export const gamesCatalog: GameCatalogItem[] = [
  {
    key: "printr",
    name: "PrintR",
    studio: "BuidLer Labs",
    status: "LIVE",
    short: "TradingView-style score chase. Commit & Close. Closing pressure. Badges + leaderboards.",
    hero: "Fast chart sessions where your score follows the tape.",
    playPath: "/printr",
    landingPath: "/printr/landing",
    icon: "⚡",
    color: "#3B82F6",
    creditCost: "1 session",
  },
  {
    key: "seeker-tiles",
    name: "Seeker Tiles",
    studio: "BuidLer Labs",
    status: "LIVE",
    short: "4-player competitive tile hunt. Reveal tiles, steal points, dodge elimination. Last one standing wins.",
    hero: "Multiplayer tile-reveal arena with real-time turns.",
    playPath: "/seeker-tiles",
    icon: "🎯",
    color: "#8B5CF6",
    creditCost: "1 credit",
  },
  {
    key: "lucky8",
    name: "BuidL Lucky 8",
    studio: "BuidLer Labs",
    status: "LIVE",
    short: "Pick 8 numbers, match the hourly draw, win the prize pool. Simple, fast, addictive.",
    hero: "Hourly 8-number lottery with growing prize pools.",
    playPath: "/lucky8",
    icon: "🎱",
    color: "#F59E0B",
    creditCost: "10 credits",
  },
];

export type InterstitialType = "tip" | "promo" | "stat" | "didyouknow";

export type InterstitialSlide = {
  type: InterstitialType;
  text: string;
  gameKey?: string; // won't show when navigating TO this game
  icon?: string;
};

export const interstitialSlides: InterstitialSlide[] = [
  // Game promos
  { type: "promo", text: "Think you can read the market? PrintR tests your tape-reading skills.", gameKey: "printr", icon: "⚡" },
  { type: "promo", text: "Seeker Tiles: Outsmart 3 other players in a battle of wits and luck.", gameKey: "seeker-tiles", icon: "🎯" },
  { type: "promo", text: "Lucky 8: Pick your numbers and watch the hourly draw. Next winner could be you!", gameKey: "lucky8", icon: "🎱" },
  
  // Gameplay tips
  { type: "tip", text: "In PrintR, timing your Commit matters. Watch the volatility!", icon: "⚡" },
  { type: "tip", text: "Seeker Tiles tip: Corner tiles are less likely to be stolen early.", icon: "🎯" },
  { type: "tip", text: "Lucky 8: Spread your numbers across high and low ranges for better coverage.", icon: "🎱" },
  { type: "tip", text: "Hot streak? Your multiplier grows with consecutive wins.", icon: "🔥" },
  
  // Credit system facts
  { type: "didyouknow", text: "1 USDC buys 4 session credits. The more you buy, the better the value.", icon: "💰" },
  { type: "didyouknow", text: "Credits are arcade tokens, not crypto. No gas fees to play!", icon: "🎮" },
  { type: "didyouknow", text: "Your streak persists between sessions. Keep it alive!", icon: "⚡" },
  
  // Fun stats
  { type: "stat", text: "Over 10,000 rounds played across all Kreation Studios games!", icon: "📊" },
  { type: "stat", text: "The longest PrintR streak ever recorded: 47 wins in a row!", icon: "🏆" },
  { type: "stat", text: "Lucky 8 has awarded over 5,000 USDC in prizes this month.", icon: "🎱" },
  { type: "stat", text: "Average Seeker Tiles match lasts 4 minutes. Quick battles!", icon: "⏱️" },
  
  // More tips
  { type: "tip", text: "Check the leaderboard to see what the top players are doing.", icon: "📈" },
  { type: "didyouknow", text: "All game outcomes are provably fair using VRF technology.", icon: "🔐" },
];
