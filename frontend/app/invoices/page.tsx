"use client";

import Placeholder from "@/pages/Placeholder";
import { Receipt } from "lucide-react";

export default function InvoicesPage() {
  return (
    <Placeholder
      title="Invoices"
      description="View and manage all sales invoices with search and export capabilities."
      icon={Receipt}
    />
  );
}

