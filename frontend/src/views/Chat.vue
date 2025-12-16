<template>
  <ChatInterface :case-id="caseId" />
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import ChatInterface from '../components/ChatInterface.vue';

const route = useRoute();
const caseId = computed(() => route.params.caseId || null);
</script>

