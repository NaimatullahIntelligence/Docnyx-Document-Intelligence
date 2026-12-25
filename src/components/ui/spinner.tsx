"use client"

import { cn } from "cn"
import { Loader2Icon } from "lucide-react"
import { useT } from "@/components/i18n/text"

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  const translate = useT()
  return (
    <Loader2Icon
      role="status"
      aria-label={translate("aria.loading")}
      className={cn("size-4 animate-spin motion-reduce:animate-none", className)}
      {...props}
    />
  )
}

export { Spinner }
