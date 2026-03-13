"use client";

import Link from "next/link";
import { EHRSummary } from "@/lib/types";

interface EHRListProps {
  ehrs: EHRSummary[];
}

export function EHRList({ ehrs }: EHRListProps) {
  if (ehrs.length === 0) {
    return (
      <p className="text-center text-gray-400 py-8">
        Nenhum prontuário encontrado.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {ehrs.map((ehr) => (
        <Link
          key={ehr.id}
          href={`/ehrs/${ehr.id}`}
          className="block rounded-lg border border-gray-200 bg-white p-4 hover:border-blue-400 hover:shadow-sm transition-all"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-800">{ehr.patient_name}</p>
              <p className="text-sm text-gray-500">
                {new Date(ehr.created_at).toLocaleString("pt-BR")}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                ehr.consultation_type === "presencial"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-purple-100 text-purple-700"
              }`}
            >
              {ehr.consultation_type === "presencial"
                ? "Presencial"
                : "Telemedicina"}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
