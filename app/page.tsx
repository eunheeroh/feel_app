"use client";

import { useState } from "react";
import { Loader2, Sparkles, Smile, Frown, Meh, Quote } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  MAX_INPUT_LENGTH,
  type SentimentLabel,
  type SentimentResult,
} from "@/lib/sentiment";

const LABEL_META: Record<
  SentimentLabel,
  {
    title: string;
    icon: typeof Smile;
    accent: string; // 텍스트/아이콘 색
    bar: string; // 막대 색
    ring: string; // 카드 강조 링/배경
  }
> = {
  positive: {
    title: "긍정",
    icon: Smile,
    accent: "text-emerald-600 dark:text-emerald-400",
    bar: "bg-emerald-500",
    ring: "bg-emerald-500/10 ring-emerald-500/30",
  },
  negative: {
    title: "부정",
    icon: Frown,
    accent: "text-rose-600 dark:text-rose-400",
    bar: "bg-rose-500",
    ring: "bg-rose-500/10 ring-rose-500/30",
  },
  neutral: {
    title: "중립",
    icon: Meh,
    accent: "text-amber-600 dark:text-amber-400",
    bar: "bg-amber-500",
    ring: "bg-amber-500/10 ring-amber-500/30",
  },
};

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SentimentResult | null>(null);

  async function handleAnalyze() {
    if (!text.trim() || loading) return;

    // 입력 길이 제한 (서버 호출 전 클라이언트에서도 안내)
    if (text.length > MAX_INPUT_LENGTH) {
      setResult(null);
      setError(
        `입력이 너무 깁니다. 최대 ${MAX_INPUT_LENGTH}자까지 분석할 수 있어요. (현재 ${text.length}자)`
      );
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "분석에 실패했습니다.");
      setResult(data as SentimentResult);
    } catch (e) {
      // fetch 자체 실패(네트워크 끊김 등)와 서버가 내려준 오류 메시지를 구분해 안내
      const isNetwork = e instanceof TypeError;
      setError(
        isNetwork
          ? "네트워크 오류로 요청을 보내지 못했습니다. 연결 상태를 확인해 주세요."
          : e instanceof Error
            ? e.message
            : "분석에 실패했습니다."
      );
    } finally {
      setLoading(false);
    }
  }

  const overLimit = text.length > MAX_INPUT_LENGTH;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 py-10 sm:py-16">
      <header className="space-y-3 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
          <Sparkles className="size-4" />
          AI Sentiment Analysis
        </div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          AI 감성 분석기
        </h1>
        <p className="text-muted-foreground">
          텍스트를 입력하면 AI가 감성을 분석해 드립니다.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>텍스트 입력</CardTitle>
          <CardDescription>
            분석하고 싶은 문장이나 문단을 자유롭게 입력하세요.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                handleAnalyze();
              }
            }}
            placeholder="예) 오늘 날씨도 좋고 기분이 정말 최고예요!"
            disabled={loading}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span
              className={cn(
                "text-xs text-muted-foreground",
                overLimit && "font-medium text-rose-600 dark:text-rose-400"
              )}
            >
              {text.length.toLocaleString()} / {MAX_INPUT_LENGTH.toLocaleString()}자
              {overLimit ? " · 길이 초과" : " · ⌘/Ctrl + Enter 로도 분석"}
            </span>
            <Button
              onClick={handleAnalyze}
              disabled={loading || !text.trim() || overLimit}
              size="lg"
              className="w-full sm:w-auto"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" />
                  분석 중...
                </>
              ) : (
                <>
                  <Sparkles />
                  감성 분석하기
                </>
              )}
            </Button>
          </div>
          {error && (
            <p className="animate-result-in text-sm font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {result && <ResultCard result={result} />}
    </main>
  );
}

function ResultCard({ result }: { result: SentimentResult }) {
  const meta = LABEL_META[result.label];
  const Icon = meta.icon;

  const rows: { label: SentimentLabel }[] = [
    { label: "positive" },
    { label: "neutral" },
    { label: "negative" },
  ];

  return (
    <Card className="animate-result-in overflow-hidden">
      <CardHeader>
        <CardTitle>분석 결과</CardTitle>
        <CardDescription>AI가 판단한 감성입니다.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 대표 결과 */}
        <div
          className={cn(
            "flex items-center gap-4 rounded-xl p-5 ring-1",
            meta.ring
          )}
        >
          <div
            className={cn(
              "flex size-16 shrink-0 items-center justify-center rounded-full bg-background/60",
              meta.accent
            )}
          >
            <Icon className="size-9" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm text-muted-foreground">감성 판정</p>
            <p className={cn("text-3xl font-bold", meta.accent)}>
              {meta.title}
            </p>
            <p className="text-sm text-muted-foreground">
              신뢰도 {Math.round(result.confidence * 100)}%
            </p>
          </div>
        </div>

        {/* 세부 점수 막대 */}
        <div className="space-y-3">
          {rows.map(({ label }) => {
            const value = result.scores[label];
            const rowMeta = LABEL_META[label];
            return (
              <div key={label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span
                    className={cn(
                      "font-medium",
                      label === result.label
                        ? rowMeta.accent
                        : "text-muted-foreground"
                    )}
                  >
                    {rowMeta.title}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {Math.round(value * 100)}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", rowMeta.bar)}
                    style={{
                      width: `${Math.max(value * 100, 2)}%`,
                      transition: "width 0.7s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* 분석 이유 */}
        {result.reason && (
          <div className="flex gap-3 rounded-xl bg-muted/60 p-4">
            <Quote className="size-4 shrink-0 translate-y-0.5 text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-sm font-medium">분석 이유</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {result.reason}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
