<script setup lang="ts">
import { Plus } from "lucide-vue-next";
import { Button } from "../components/ui/button";
defineProps<{ label: string }>();
</script>
<template>
  <Button
    type="button"
    size="icon"
    variant="ghost"
    class="create-action"
    :aria-label="label"
    :title="label"
    ><Plus class="size-icon" :size="22"
  /></Button>
</template>
