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
