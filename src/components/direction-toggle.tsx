"use client";

import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useDirection } from "@/components/direction";

export function DirectionToggle() {
  const { direction, toggleDirection } = useDirection();
  const label =
    direction === "rtl"
      ? "Switch to left-to-right (English)"
      : "Switch to right-to-left (العربية)";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          onClick={toggleDirection}
        >
          <Languages className="size-[18px]" />
          <span className="sr-only" aria-live="polite">
            {direction === "rtl" ? "Right-to-left" : "Left-to-right"}
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
