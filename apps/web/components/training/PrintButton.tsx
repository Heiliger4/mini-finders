"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export const PrintButton = () => <Button size="lg" className="print:hidden" onClick={() => window.print()}><Printer className="size-4" /> Print or save as PDF</Button>;
