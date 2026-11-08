import * as React from "react"
import { cn } from "@/lib/utils"

type SkeletonVariant = "line" | "circle" | "text" | "avatar" | "button" | "card"

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant
  className?: string
  width?: string | number
  height?: string | number
}

function Skeleton({
  className,
  variant = "line",
  width,
  height,
  ...props
}: SkeletonProps) {
  const baseStyles = cn(
    "animate-pulse rounded-md skel-shimmer",
    variant === "circle" && "rounded-full",
    variant === "avatar" && "rounded-full",
    width ? `w-${typeof width === "number" ? width : width}` : "w-full",
    height ? `h-${typeof height === "number" ? height : height}` : variant === "circle" || variant === "avatar" ? "h-10 w-10" : "h-4",
    className
  )

  return <div className={baseStyles} {...props} />
}

export { Skeleton }
export type { SkeletonVariant }
