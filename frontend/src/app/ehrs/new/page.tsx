"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function NewEHRRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return <p className="text-center text-gray-400 py-8">Redirecionando...</p>;
}
