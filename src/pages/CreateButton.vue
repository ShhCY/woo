<script setup lang="ts">
import { Plus } from "@lucide/vue";
import IconButton from "../components/ui/IconButton.vue";
defineProps<{ label: string }>();
</script>
<template>
  <IconButton
    :shortcut="label === '新增物品' ? 'N' : undefined"
    :label="label"
    class="create-action"
    ><Plus class="size-icon" :size="20"
  /></IconButton>
</template>
