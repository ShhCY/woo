<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { Check, Minus } from "@lucide/vue";
import { reactiveOmit } from "@vueuse/core";
import { cn } from "./cn";
import {
  type CheckboxRootEmits,
  type CheckboxRootProps,
  CheckboxIndicator,
  CheckboxRoot,
  useForwardPropsEmits,
} from "reka-ui";

const props = defineProps<
  CheckboxRootProps & { class?: HTMLAttributes["class"] }
>();
const emits = defineEmits<CheckboxRootEmits>();

const delegatedProps = reactiveOmit(props, "class");

const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <CheckboxRoot
    v-slot="slotProps"
    data-slot="checkbox"
    v-bind="forwarded"
    :class="
      cn(
        'peer border-input data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )
    "
  >
    <CheckboxIndicator
      data-slot="checkbox-indicator"
      class="grid place-content-center text-current transition-none"
    >
      <slot v-bind="slotProps">
        <Minus
          v-if="props.modelValue === 'indeterminate'"
          class="size-3.5"
        /><Check v-else class="size-3.5" />
      </slot>
    </CheckboxIndicator>
  </CheckboxRoot>
</template>

<style>
button[data-slot="checkbox"][aria-checked="true"],
button[data-slot="checkbox"][aria-checked="mixed"] {
  background: var(--primary);
  color: var(--surface);
  border-color: var(--primary);
}
button[data-slot="checkbox"] {
  aspect-ratio: 1;
  min-width: 16px;
  max-width: 16px;
  max-height: 16px;
  display: inline-grid;
  place-items: center;
  width: 16px;
  height: 16px;
  min-height: 16px;
  border: 1px solid var(--muted);
  background: var(--surface);
  border-radius: 4px;
  flex: none;
  padding: 0;
  border-style: solid;
}
</style>
