import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseApp } from "@/components/case/CaseApp";

export const metadata: Metadata = { title: "Aapka case · Haq Saathi" };

type Params = { params: Promise<{ id: string }> };

/** The shell renders at once; only the case id waits for the request. */
export default function CasePage({ params }: Params) {
  return (
    <Suspense fallback={<div className="h-dvh" aria-busy="true" />}>
      <CaseFromParams params={params} />
    </Suspense>
  );
}

async function CaseFromParams({ params }: Params) {
  const { id } = await params;
  return <CaseApp caseId={id} />;
}
