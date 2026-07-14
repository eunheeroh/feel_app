import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 감성 분석기",
  description: "텍스트를 입력하면 AI가 감성을 분석해 드립니다.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
