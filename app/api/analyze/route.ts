import { NextResponse } from "next/server";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";

import {
  MAX_INPUT_LENGTH,
  type SentimentLabel,
  type SentimentResult,
} from "@/lib/sentiment";

// Gemini가 반환할 구조 (0~100 정수 점수 + 라벨 + 이유)
const geminiSchema = z.object({
  label: z
    .enum(["positive", "negative", "neutral"])
    .describe("가장 대표적인 감성"),
  scores: z
    .object({
      positive: z.number().min(0).max(100),
      negative: z.number().min(0).max(100),
      neutral: z.number().min(0).max(100),
    })
    .describe("각 감성의 신뢰도(백분율). 세 값의 합은 100에 가깝게."),
  reason: z
    .string()
    .describe("왜 그렇게 판단했는지 한국어로 1~2문장의 간단한 설명"),
});

export async function POST(request: Request) {
  // 1) 입력 파싱 및 검증
  let text = "";
  try {
    const body = await request.json();
    text = typeof body?.text === "string" ? body.text.trim() : "";
  } catch {
    return NextResponse.json(
      { error: "요청 형식이 올바르지 않습니다." },
      { status: 400 }
    );
  }

  if (!text) {
    return NextResponse.json(
      { error: "분석할 텍스트를 입력해 주세요." },
      { status: 400 }
    );
  }

  // 2) 입력 길이 제한 안내
  if (text.length > MAX_INPUT_LENGTH) {
    return NextResponse.json(
      {
        error: `입력이 너무 깁니다. 최대 ${MAX_INPUT_LENGTH}자까지 분석할 수 있어요. (현재 ${text.length}자)`,
      },
      { status: 413 }
    );
  }

  // 3) API 키 확인 — 없으면 오류 메시지 반환
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey || apiKey === "your_api_key_here") {
    return NextResponse.json(
      {
        error:
          "API 키가 설정되지 않았습니다. 프로젝트 루트의 .env.local 파일에 GOOGLE_GENERATIVE_AI_API_KEY를 등록해 주세요.",
      },
      { status: 500 }
    );
  }

  // 4) Gemini 호출
  try {
    const google = createGoogleGenerativeAI({ apiKey });

    const { object } = await generateObject({
      // gemini-2.5-flash 는 신규 사용자 호출이 제한되어, 최신 flash 별칭을 사용합니다.
      model: google("gemini-flash-latest"),
      schema: geminiSchema,
      system:
        "당신은 한국어 텍스트 감성 분석 전문가입니다. 주어진 텍스트의 감성을 긍정(positive)/부정(negative)/중립(neutral)으로 분류하고, 각 감성의 신뢰도를 백분율로, 판단 이유를 한국어로 간결하게 제시하세요.",
      prompt: `다음 텍스트의 감성을 분석하세요:\n\n"""${text}"""`,
    });

    // 점수 정규화 (합계 1 로) → 화면에서 %로 표시
    const raw = object.scores;
    const sum = raw.positive + raw.negative + raw.neutral || 1;
    const scores = {
      positive: raw.positive / sum,
      negative: raw.negative / sum,
      neutral: raw.neutral / sum,
    };

    const label = object.label as SentimentLabel;
    const result: SentimentResult = {
      label,
      confidence: scores[label],
      scores,
      reason: object.reason,
    };

    return NextResponse.json(result);
  } catch (err) {
    // 5) 네트워크/인증/기타 오류 안내
    console.error("Gemini 분석 오류:", err);
    const message = err instanceof Error ? err.message : "";

    if (/api key|unauthenticated|permission|invalid/i.test(message)) {
      return NextResponse.json(
        { error: "API 키가 유효하지 않습니다. 키를 다시 확인해 주세요." },
        { status: 401 }
      );
    }
    if (/fetch failed|network|ENOTFOUND|ETIMEDOUT|timeout/i.test(message)) {
      return NextResponse.json(
        {
          error:
            "네트워크 오류로 분석에 실패했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "분석 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 }
    );
  }
}
