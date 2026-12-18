import type { Metadata } from "next";
import "./globals.css";
import { SettingsProvider } from "@/context/SettingsProvider";

export const metadata: Metadata = {
  title: "Ritesh Mandal | AI/ML Developer",
  description:
    "Personal portfolio of Ritesh Mandal — exploring AI, machine learning, deep learning and modern software development.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <SettingsProvider>{children}</SettingsProvider>
      </body>
    </html>
  );
}
