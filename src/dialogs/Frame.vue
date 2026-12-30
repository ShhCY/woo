<script setup lang="ts">
import { useUpdateGuard } from "../app/pwa/guards";
import IconButton from "../components/ui/IconButton.vue";
import { DialogRoot, DialogContent, DialogTitle, DialogOverlay } from "reka-ui";
import { Button } from "../components/ui/button";

import { ref, nextTick } from "vue";
import { X } from "@lucide/vue";
import { ask } from "../app/components/feedback.ts";
import { useBackDismiss } from "../composables/useBackDismiss";
import { closeModal } from "../app/components/modal.ts";
const props = defineProps<{
  title: string;
  destructive?: boolean;
  saveId?: string;
  action?: string;
  wide?: boolean;
  dirty?: boolean;
  submit?: () => void | Promise<void>;
}>();
useUpdateGuard(() => !!props.dirty, "draft");
const root = ref<HTMLFormElement>(),
  error = ref(""),
  busy = ref(false),
  feedback = ref<HTMLElement>();
async function cancel() {
  if (
    !busy.value &&
    (!props.dirty || (await ask("放弃未保存的修改？", "放弃修改", true)))
  )
    closeModal();
}
useBackDismiss(
  () => true,
  () => {
    void cancel();
  },
);
async function save() {
  if (busy.value) return;
  busy.value = true;
  try {
    await props.submit?.();
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
    await nextTick();
    feedback.value?.focus();
  } finally {
    busy.value = false;
  }
}
function initialFocus(event: Event) {
  const initial = root.value?.querySelector<HTMLElement>(
    "[autofocus],input:not([type=hidden]),select,textarea",
  );
  if (initial) {
    event.preventDefault();
    initial.focus();
  }
}
function submitShortcut(event: KeyboardEvent) {
  if (
    event.key !== "Enter" ||
    !(event.ctrlKey || event.metaKey) ||
    event.altKey ||
    event.shiftKey ||
    event.repeat ||
    event.isComposing ||
    event.defaultPrevented ||
    !props.saveId ||
    props.destructive ||
    busy.value
  )
    return;
  event.preventDefault();
  root.value?.requestSubmit();
}
</script>
<template>
  <DialogRoot :open="true" @update:open="!$event && cancel()"
    ><DialogOverlay class="modal-backdrop"
      ><DialogContent
        as-child
        :aria-describedby="undefined"
        @open-auto-focus="initialFocus"
        @escape-key-down.stop
      >
        <form
          class="modal"
          :class="{ wide }"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          ref="root"
          @submit.prevent="save"
          @keydown="submitShortcut"
          @input="error = ''"
        >
          <div class="modal-header">
            <DialogTitle class="modal-title">{{ title }}</DialogTitle>
            <slot name="header" />
            <IconButton hide-tooltip label="关闭" data-close @click="cancel"
              ><X :size="20"
            /></IconButton>
          </div>
          <div class="modal-body">
            <div
              class="field-error"
              v-if="error"
              role="alert"
              ref="feedback"
              tabindex="-1"
            >
              {{ error }}
            </div>
            <slot />
          </div>
          <div v-if="!$slots.header || $slots.footer" class="modal-footer">
            <slot name="footer"
              ><Button
                variant="neutral"
                type="button"
                id="cancelModal"
                @click="cancel"
              >
                {{ saveId ? "取消" : "关闭" }}</Button
              ><Button
                variant="primary"
                v-if="saveId"
                type="submit"
                :id="saveId"
                :disabled="busy"
              >
                {{ action || "保存" }}
              </Button></slot
            >
          </div>
        </form></DialogContent
      ></DialogOverlay
    ></DialogRoot
  >
</template>

<style>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 400;
  background: var(--overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.modal {
  background: var(--surface);
  border-radius: var(--radius-xl);
  width: min(650px, 100%);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 18px 60px var(--shadow-color);
}
.modal.wide {
  width: min(780px, 100%);
}
.modal-header {
  padding: 19px 22px;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.modal-footer {
  flex-wrap: wrap;
  align-items: center;
  padding: 14px 22px;
  border-top: 1px solid var(--line);
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
}
.modal-body {
  padding: 20px 22px;
  overflow-y: auto;
  overflow-wrap: anywhere;
}
@media (max-width: 1023px) {
  .modal-backdrop {
    padding: 10px;
  }
  .modal {
    max-height: 94dvh;
  }
}
@media (max-width: 767px) {
  .modal-backdrop .modal:has(.form-grid) {
    width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    max-width: none;
    border-radius: 0;
    padding-block: env(safe-area-inset-top) env(safe-area-inset-bottom);
  }
  .modal-backdrop:has(.form-grid) {
    padding: 0;
  }
}
.modal-title {
  font-size: 18px;
  font-weight: 600;
  flex: 1;
}
</style>
