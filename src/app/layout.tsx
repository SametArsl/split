import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import { Providers } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { LanguageProvider } from "@/context/language-context";
import { getServerLanguage } from "@/lib/i18n-server";
import { isRtl, loadMessages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "FairSplit",
  description: "Split bills with friends and see who owes whom.",
};

import { Navbar } from "@/components/ui/navbar";
import { Toaster } from "@/components/ui/toaster";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { createServer } from "@/lib/supabase-server";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createServer();
  const { data: { user } } = await supabase.auth.getUser();
  const language = await getServerLanguage();
  const messages = await loadMessages(language);

  return (
    <html lang={language} dir={isRtl(language) ? "rtl" : "ltr"} suppressHydrationWarning>
      <body
        className={`${plusJakartaSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider initialLanguage={language} initialMessages={messages}>
            <Providers>
              <Navbar user={user} />
              <main>{children}</main>
              <Toaster />
              <ConfirmDialog />
            </Providers>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
