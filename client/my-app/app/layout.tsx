import type { Metadata } from "next";
import { Inter, Cairo } from "next/font/google";
import "./globals.css";

import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { ChatProvider } from "@/context/ChatContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { Toaster } from "sonner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const cairoFont = Cairo({
  variable: "--font-cairo",
  subsets: ["latin", "arabic"],
});

export const metadata: Metadata = {
  title: "SchoolManager | Advanced Educational Management System",
  description: "A professional and comprehensive school management system for tracking students, teachers, classes, and financial records with ease.",
};

import { ReduxProvider } from "@/components/providers/redux-provider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cairoFont.variable} antialiased`}
      >
        <ReduxProvider>
          <ThemeProvider>
            <LanguageProvider>
              <ChatProvider>
                <NotificationProvider>
                  {children}
                  <Toaster position="top-center" richColors />
                </NotificationProvider>
              </ChatProvider>
            </LanguageProvider>
          </ThemeProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
