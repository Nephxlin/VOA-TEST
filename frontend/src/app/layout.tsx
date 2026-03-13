import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voa Transcription",
  description: "Real-time audio transcription service",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-gray-50">
        <nav className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-xl font-bold text-gray-800">
              Voa Transcription
            </Link>
            <div className="flex gap-4">
              <Link
                href="/"
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Nova Consulta
              </Link>
              <Link
                href="/ehrs"
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Prontuários
              </Link>
              <Link
                href="/history"
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Histórico
              </Link>
            </div>
          </div>
        </nav>
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
