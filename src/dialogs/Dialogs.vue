<script setup lang="ts">
import { Button } from "../components/ui/button";

import { Toaster } from "vue-sonner";
import "vue-sonner/style.css";
import {
  AlertDialogRoot,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogCancel,
} from "reka-ui";
import { onErrorCaptured } from "vue";
import { panels, closeModal } from "../app/components/modal.ts";
import { question, reportError } from "../app/components/feedback.ts";
import { menu } from "../app/components/menu.ts";
import { offlineStatus } from "../app/pwa/install.ts";
import Shortcuts from "./Shortcuts.vue";
import ChoiceMenu from "./ChoiceMenu.vue";
import Frame from "./Frame.vue";
import ItemForm from "./ItemForm.vue";
import DefinitionForm from "./DefinitionForm.vue";
import Manager from "./Manager.vue";

import Detail from "./Detail.vue";
import Operations from "./Operations.vue";
function answer(ok = false) {
  const q = question.value;
  question.value = undefined;
  q?.resolve(ok);
}
onErrorCaptured((e) => {
  reportError(String(e));
  return false;
});
</script>
<template>
  <Teleport to="body">
    <div
      v-for="({ key, data }, i) in panels"
      :key="key"
      v-show="i === panels.length - 1"
      :inert="i !== panels.length - 1"
      class="dialog-layer"
    >
      <ItemForm v-if="data.kind === 'item'" :panel="data" />
      <DefinitionForm v-else-if="data.kind === 'definition'" :panel="data" />
      <Manager v-else-if="data.kind === 'manager'" :system-id="data.systemId" />
      <Detail v-else-if="data.kind === 'detail'" :item="data.item" />
      <Frame v-else-if="data.kind === 'install'" title="安装东西"
        ><p>{{ data.instructions }}</p>
        <div v-if="offlineStatus" class="sync-note">{{ offlineStatus }}</div>
        <template #footer
          ><Button
            variant="ghost"
            class="btn primary"
            id="installDone"
            type="button"
            @click="closeModal"
          >
            知道了
          </Button></template
        ></Frame
      >
      <Shortcuts v-else-if="data.kind === 'shortcuts'" /><Operations
        v-else
        :panel="data"
      />
    </div>
    <ChoiceMenu
      v-if="menu"
      :key="menu.anchor.id || menu.anchor.textContent || 'menu'"
    />
    <AlertDialogRoot
      v-if="question"
      :open="true"
      @update:open="!$event && answer()"
      ><AlertDialogOverlay class="woo-alert-layer" /><AlertDialogContent
        class="confirm-dialog"
        @escape-key-down.stop
        ><AlertDialogTitle class="modal-title">{{
          question.info?.title ?? question.action
        }}</AlertDialogTitle
        ><AlertDialogDescription id="confirmMessage">{{
          question.message
        }}</AlertDialogDescription>
        <template v-if="question.info"
          ><dl class="reference-counts">
            <div v-for="[label, count] in question.info.rows" :key="label">
              <dt>{{ label }}</dt>
              <dd>{{ count }}</dd>
            </div>
          </dl>
          <p class="muted reference-hint">{{ question.info.hint }}</p></template
        >
        <div class="woo-alert-actions">
          <AlertDialogCancel
            v-if="!question.info"
            class="btn"
            value="cancel"
            @click="answer()"
            >取消</AlertDialogCancel
          ><Button
            variant="ghost"
            class="btn"
            :class="question.danger ? 'danger' : 'primary'"
            value="ok"
            @click="answer(true)"
          >
            {{ question.action }}
          </Button>
        </div></AlertDialogContent
      ></AlertDialogRoot
    ><Toaster
      position="bottom-center"
      :visible-toasts="3"
      :toast-options="{ style: { fontFamily: 'inherit' } }"
    />
  </Teleport>
</template>
<style scoped>
.reference-counts {
  margin: 16px 0;
  padding: 4px 14px;
  background: var(--bg);
  border-radius: var(--radius);
}
.reference-counts div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 40px;
  gap: 12px;
}
.reference-counts dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.reference-hint {
  font-size: 13px;
  color: #525d6c;
}
@media (max-width: 480px) {
  .reference-hint + .woo-alert-actions .btn {
    width: 100%;
    min-height: 44px;
  }
}
</style>
