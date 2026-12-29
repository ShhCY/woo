<script setup lang="ts">
import { useUpdateGuard } from "../app/pwa/guards";
import IconButton from "../components/ui/IconButton.vue";
import { DialogRoot, DialogContent, DialogTitle, DialogOverlay } from "reka-ui";
import { Button } from "../components/ui/button";

import { ref, nextTick } from "vue";
import { X } from "@lucide/vue";
import { ask } from "../app/components/feedback.ts";
import { useBackDismiss } from "../app/components/overlays";
import { closeModal } from "../app/components/modal.ts";
const props = defineProps<{
  title: string;
  saveId?: string;
  action?: string;
  wide?: boolean;
  dirty?: boolean;
  submit?: () => void | Promise<void>;
}>();
useUpdateGuard(() => !!props.dirty, "draft");
const root = ref<HTMLElement>(),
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
                variant="ghost"
                type="button"
                class="btn"
                id="cancelModal"
                @click="cancel"
              >
                {{ saveId ? "取消" : "关闭" }}</Button
              ><Button
                variant="ghost"
                v-if="saveId"
                type="submit"
                :id="saveId"
                :disabled="busy"
                class="btn primary"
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
