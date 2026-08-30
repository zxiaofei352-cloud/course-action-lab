import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Course Action Lab",
  description: "把课程理解转化为有证据的实践。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
