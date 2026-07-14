export type SentimentLabel = "positive" | "negative" | "neutral";

export interface SentimentScores {
  positive: number;
  negative: number;
  neutral: number;
}

export interface SentimentResult {
  label: SentimentLabel;
  confidence: number; // 0 ~ 1, 대표 감성의 신뢰도
  scores: SentimentScores; // 각 감성의 비율 (합계 1)
  reason: string; // 분석 이유 (한 줄 설명)
}

// 입력 텍스트 최대 길이 (요청/응답 비용 및 안정성을 위한 제한)
export const MAX_INPUT_LENGTH = 1000;
