<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "../cn";
import { Primitive, type PrimitiveProps } from "reka-ui";
import { buttonVariants, type ButtonVariants } from ".";

interface Props extends PrimitiveProps {
  variant?: ButtonVariants["variant"];
  size?: ButtonVariants["size"];
  class?: HTMLAttributes["class"];
}

const props = withDefaults(defineProps<Props>(), {
  as: "button",
});
</script>

<template>
  <Primitive
    data-slot="button"
    :data-variant="variant"
    :data-size="size"
    :as="as"
    :as-child="asChild"
    :class="cn(buttonVariants({ variant, size }), props.class)"
  >
    <slot />
  </Primitive>
</template>

<style>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1.5;
  vertical-align: middle;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--icon-color);
  border-radius: var(--radius-md);
  padding: 0 14px;
  transition: 0.15s;
  min-height: var(--control-height);
}
.btn.primary {
  color: var(--surface);
  background: var(--primary);
  border-color: var(--primary);
}
.btn.danger {
  color: var(--red);
}
.btn.small {
  padding-inline: 10px;
  font-size: var(--font-sm);
}
</style>
