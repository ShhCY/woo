import { cva, type VariantProps } from "class-variance-authority";

export { default as Button } from "./Button.vue";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        neutral: "btn",
        primary: "btn primary",
        danger: "btn danger",
        ghost: "ghost",
      },
      size: { default: "", icon: "woo-icon" },
    },
    defaultVariants: { variant: "neutral", size: "default" },
  },
);
export type ButtonVariants = VariantProps<typeof buttonVariants>;
