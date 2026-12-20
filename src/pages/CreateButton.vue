<script setup lang="ts">
import { Plus } from "lucide-vue-next";
import IconButton from "../components/ui/IconButton.vue";
defineProps<{ label: string }>();
</script>
<template>
  <IconButton :label="label" class="create-action"
    ><Plus class="size-icon" :size="22"
  /></IconButton>
</template>
