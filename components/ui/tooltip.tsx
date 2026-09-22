"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const Tooltip = ({ children, className }: { children: React.ReactNode, className?: string }) => {
  return (
    <div className={cn("group relative inline-flex", className)}>
      {children}
    </div>
  )
}

const TooltipTrigger = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("", className)} {...props} />
  )
)
TooltipTrigger.displayName = "TooltipTrigger"

const TooltipContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full invisible z-50 overflow-hidden rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground opacity-0 shadow-md transition-all group-hover:visible group-hover:opacity-100",
        className
      )}
      {...props}
    >
      {children}
      <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-primary" />
    </div>
  )
)
TooltipContent.displayName = "TooltipContent"

export { Tooltip, TooltipTrigger, TooltipContent }
