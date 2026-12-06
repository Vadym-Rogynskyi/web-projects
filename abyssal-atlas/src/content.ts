export type Source = {
  id: string;
  title: string;
  url: string;
  publisher: string;
};

export type OceanZone = {
  id: string;
  name: string;
  depthRange: string;
  descriptor: string;
  explanation: string;
  sourceIds: string[];
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  correctFeedback: string;
  incorrectFeedback: string;
  sourceIds: string[];
};

export type DailyFact = {
  id: string;
  text: string;
  sourceIds: string[];
};

export type OceanContent = {
  title: string;
  description: string;
  zones: OceanZone[];
  quiz: QuizQuestion[];
  dailyFacts: DailyFact[];
  sources: Source[];
  contact: {
    displayName: string;
    linkedinUrl: string;
    handshakeUrl: string;
    note: string;
  };
};

export function getTodayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDailyFactIndex(dayKey: string, count: number): number {
  if (count < 1) return 0;
  const [year, month, day] = dayKey.split("-").map(Number);
  const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  return ((dayNumber % count) + count) % count;
}

function isProfileUrl(value: string, hosts: string[]): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`)) && url.pathname.length > 1;
  } catch {
    return false;
  }
}

export function isValidLinkedInUrl(value: string): boolean {
  return isProfileUrl(value, ["linkedin.com"]);
}

export function isValidHandshakeUrl(value: string): boolean {
  return isProfileUrl(value, ["joinhandshake.com"]);
}
