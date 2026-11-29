import type { Metadata } from "next";
import { Suspense } from "react";
import { PapersScreen } from "@/components/papers/PapersScreen";

export const metadata: Metadata = { title: "Claim ke kagaz · Haq Saathi" };

type Params = { params: Promise<{ id: string }> };

export default function PapersPage({ params }: Params) {
  return (
    <Suspense fallback={<div className="h-dvh" aria-busy="true" />}>
      <PapersFromParams params={params} />
    </Suspense>
  );
}

async function PapersFromParams({ params }: Params) {
  const { id } = await params;
  return <PapersScreen caseId={id} />;
}
