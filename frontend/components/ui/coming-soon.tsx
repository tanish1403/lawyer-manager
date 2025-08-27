"use client";

import { Clock, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface ComingSoonProps {
  title?: string;
  description?: string;
}

export function ComingSoon({
  title = "Coming Soon",
  description = "This feature is currently under development and will be available shortly. Thank you for your patience.",
}: ComingSoonProps) {
  const router = useRouter();

  return (
    <div className="flex h-full min-h-[80vh] flex-col items-center justify-center p-4 text-center">
      <div className="flex max-w-md flex-col items-center gap-2">
        <div className="mb-4 rounded-full bg-primary/10 p-3">
          <Clock className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mb-6 text-muted-foreground">{description}</p>
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Go Back
        </Button>
      </div>
    </div>
  );
}
