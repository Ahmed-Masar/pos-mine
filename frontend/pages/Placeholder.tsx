"use client";

import { Card } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface PlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

const Placeholder = ({ title, description, icon: Icon }: PlaceholderProps) => {
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-serif font-bold text-foreground">{title}</h1>

      <Card className="glass-card shadow-elegant p-12">
        <div className="text-center">
          <div className="w-24 h-24 rounded-2xl gradient-primary mx-auto mb-6 flex items-center justify-center">
            <Icon className="w-12 h-12 text-primary-foreground" />
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Placeholder;
