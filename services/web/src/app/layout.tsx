import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AuthProvider } from "@/components/auth/SessionManager";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Interview Pro - Master Your Interview Skills",
  description: "Practice interviews with AI-powered feedback, multi-modal analysis, and personalized improvement recommendations.",
  keywords: ["interview", "practice", "AI", "feedback", "career", "job preparation"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        <ErrorBoundary>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
