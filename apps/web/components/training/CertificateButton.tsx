"use client";

import { PdfButton } from "@/components/pdf/PdfButton";

export const CertificateButton = (props: { name: string; date: string; code: string }) => <PdfButton className="print:hidden" make={async () => (await import("@/components/pdf/certificate")).certificatePdf(props)} />;
