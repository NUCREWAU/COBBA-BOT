import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
  {
    variants: {
      variant: {
        accent: "bg-accent text-[#050505] shadow-[0_0_40px_rgba(242,107,29,0.45)]",
        outline: "border border-white/25 bg-transparent text-white",
        paper: "border border-[#CFCBC2] bg-white text-ink",
      },
      size: {
        md: "px-5 py-3 text-[15px]",
        lg: "px-7 py-[18px] text-base",
      },
    },
    defaultVariants: { variant: "accent", size: "md" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
