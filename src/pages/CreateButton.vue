<script setup lang="ts">
import { Plus } from "@lucide/vue";
import IconButton from "../components/ui/IconButton.vue";
defineProps<{ label: string }>();
</script>
<template>
  <IconButton :label="label" class="create-action"
    ><Plus class="size-icon" :size="20"
  /></IconButton>
</template>
