import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agent 工程手册 · 从学习到业务交付",
  description: "有出处的中文 Agent 业务开发学习工作台：32 课、交互实验、企业项目、面试练习与跨设备学习笔记。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
