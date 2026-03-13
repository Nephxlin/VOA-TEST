"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EHRList } from "@/components/EHRList";
import { getEHRs } from "@/lib/api";
import { EHRSummary } from "@/lib/types";

export default function EHRsPage() {
  const [ehrs, setEHRs] = useState<EHRSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getEHRs()
      .then((data) => {
        setEHRs(data.items);
        setTotal(data.total);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Prontuários</h1>
          <p className="text-sm text-gray-500">
            {total} prontuário{total !== 1 ? "s" : ""} encontrado
            {total !== 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/"
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Novo Prontuário
        </Link>
      </div>

      {loading && (
        <p className="text-center text-gray-400 py-8">Carregando...</p>
      )}
      {error && (
        <p className="text-center text-red-500 py-8">Erro: {error}</p>
      )}
      {!loading && !error && <EHRList ehrs={ehrs} />}
    </div>
  );
}
