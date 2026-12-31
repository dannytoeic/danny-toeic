import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '데니토익 | 부산대 파고다 토익 수강생 홈페이지',
  description: '부산대 파고다 데니토익 600·800반. 월간 캘린더와 시간표, 신규 수강 안내, 수강생 학습 페이지입니다.',
  alternates: { canonical: 'https://danny-toeic.vercel.app/' },
  robots: { index: true, follow: true },
  verification: { other: { 'naver-site-verification': '7b877ef95ba3fde946ea8a0d971ec5300b0f937a' } },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}