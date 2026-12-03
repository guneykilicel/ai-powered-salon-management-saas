"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { type VariantProps } from "class-variance-authority"
import { useFormStatus } from "react-dom"

import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import { buttonVariants } from "@/components/ui/button-variants"

function Button({
  className,
  variant = "default",
  size = "default",
  type,
  children,
  disabled,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  // İçinde bulunduğu <form action={...}> gönderilirken bu, o formun submit
  // butonuysa kendini kilitler ve spinner gösterir.
  const { pending } = useFormStatus()
  const submitting = type === "submit" && pending
  return (
    <ButtonPrimitive
      data-slot="button"
      type={type}
      disabled={disabled || submitting}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {submitting ? <Spinner /> : null}
      {children}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
