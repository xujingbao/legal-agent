<template>
  <ChatInterface :case-id="caseId" />
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import ChatInterface from '../components/ChatInterface.vue';

const route = useRoute();
// 确保 caseId 类型一致（数字或 null）
const caseId = computed(() => {
  const id = route.params.caseId;
  return id ? (typeof id === 'string' ? parseInt(id) : id) : null;
});
</script>


