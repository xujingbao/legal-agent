<template>
  <div :class="['message-item', `message-${message.role}`]">
    <div class="message-content">
      <div class="message-text">
        <div v-if="message.role === 'user'">{{ message.content }}</div>
        <div v-else>
          <MarkdownRender 
            v-if="message.content"
            :custom-id="`ai-message-${messageIndex}`"
            :content="message.content"
            :typewriter="isStreaming"
            :code-block-stream="isStreaming"
            :initial-render-batch-size="isStreaming ? 12 : 9999"
            :render-batch-size="isStreaming ? 24 : 9999"
            :render-batch-delay="isStreaming ? 25 : 0"
            :viewport-priority="false"
          />
          <div v-if="message.loading" class="message-loading">
            <span>AI 正在思考...</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { MarkdownRender } from 'markstream-vue';

const props = defineProps({
  message: {
    type: Object,
    required: true
  },
  messageIndex: {
    type: Number,
    required: true
  }
});

const isStreaming = computed(() => !!props.message.loading);
</script>

<style scoped>
.message-item {
  display: flex;
  margin-bottom: 16px;
  animation: fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message-user {
  justify-content: flex-end;
}

.message-content {
  min-width: 0;
}

.message-assistant .message-content {
  max-width: 100%;
}

.message-user .message-content {
  text-align: right;
  max-width: 80%;
}

.message-text {
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
  padding: 14px 18px;
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06);
  word-wrap: break-word;
  line-height: 1.7;
  min-height: 20px;
  border: 1px solid rgba(0, 0, 0, 0.04);
}

.message-user .message-text {
  background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
  color: #fff;
  display: inline-block;
  width: fit-content;
  max-width: 100%;
  box-shadow: 0 3px 12px rgba(0, 123, 255, 0.3), 0 2px 6px rgba(0, 123, 255, 0.2);
  border: none;
}

.message-assistant .message-text {
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
  color: #212529;
}

.message-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #999;
  font-size: 14px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e0e0e0;
}

.message-text :deep(p) {
  margin: 0.5em 0;
}

.message-text :deep(ul), .message-text :deep(ol) {
  margin: 0.5em 0;
  padding-left: 1.5em;
}

.message-text :deep(code) {
  background-color: #f4f4f4;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
}

.message-text :deep(pre) {
  background-color: #f4f4f4;
  padding: 12px;
  border-radius: 4px;
  overflow-x: auto;
}

.message-text :deep(blockquote) {
  border-left: 4px solid #ddd;
  padding-left: 16px;
  margin: 1em 0;
  color: #666;
}

.message-text :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 12px 0;
  font-size: 14px;
}

.message-text :deep(table th),
.message-text :deep(table td) {
  border: 1px solid #e0e0e0;
  padding: 8px 12px;
  text-align: left;
}

.message-text :deep(table th) {
  background-color: #f5f5f5;
  font-weight: 600;
  color: #333;
}

.message-text :deep(table tr:nth-child(even)) {
  background-color: #fafafa;
}

.message-text :deep(table tr:hover) {
  background-color: #f0f0f0;
}
</style>

