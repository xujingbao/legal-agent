<template>
  <div class="message-list" ref="messageListRef">
    <MessageItem
      v-for="(message, index) in messages"
      :key="index"
      :message="message"
      :message-index="index"
    />
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue';
import MessageItem from './MessageItem.vue';

const props = defineProps({
  messages: {
    type: Array,
    default: () => []
  }
});

const messageListRef = ref(null);

// 暴露 ref 给父组件
defineExpose({
  scrollTop: messageListRef,
  scrollHeight: messageListRef
});

watch(() => props.messages, () => {
  nextTick(() => {
    if (messageListRef.value) {
      messageListRef.value.scrollTop = messageListRef.value.scrollHeight;
    }
  });
}, { deep: true });
</script>

<style scoped>
.message-list {
  padding: 16px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .message-list {
    padding: 12px;
  }
}
</style>

