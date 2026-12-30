<script setup lang="ts">
defineProps<{ label: string; target?: string }>();
</script>
<template>
  <div class="form-group woo-form-field">
    <div class="field-heading">
      <label :for="target">{{ label }}</label><slot name="action" />
    </div>
    <slot />
  </div>
</template>

<style>
.woo-form-field .field-heading {
  display: flex;
  align-items: center;
  height: var(--control-compact);
  gap: 4px;
  margin-bottom: 6px;
}
.woo-form-field .field-heading label {
  margin: 0;
}
.field-heading button.create-action {
  width: var(--control-compact);
  height: var(--control-compact);
  min-height: var(--control-compact);
  padding: 0;
  color: var(--muted);
  background: transparent;
}
.field-heading button.create-action:hover {
  color: var(--primary-text);
}
.field-heading .create-action svg {
  width: var(--icon-small);
  height: var(--icon-small);
}
@media (max-width: 767px), (pointer: coarse) {
  .field-heading button.create-action {
    position: relative;
  }
  .field-heading button.create-action::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
  .woo-form-field .field-heading {
    margin-bottom: 10px;
  }
}
.woo-form-field {
  min-width: 0;
}
</style>
