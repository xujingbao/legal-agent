<template>
  <div :class="['message-item', `message-${message.role}`]">
    <div class="message-avatar">
      <FaUser v-if="message.role === 'user'" />
      <FaRobot v-else />
    </div>
    <div class="message-content">
      <div class="message-text">
        <div v-if="message.role === 'user'">{{ message.content }}</div>
        <div v-else>
          <MarkdownRender 
            v-if="message.content"
            :custom-id="`ai-message-${messageIndex}`"
            :content="message.content"
            :typewriter="true"
            :code-block-stream="true"
            :initial-render-batch-size="12"
            :render-batch-size="24"
            :render-batch-delay="25"
            :viewport-priority="true"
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
import { MarkdownRender } from 'markstream-vue';
import { FaUser, FaRobot } from 'vue-icons-plus/fa';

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
</script>

<style scoped>
.message-item {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  animation: fadeIn 0.3s ease-in;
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
  flex-direction: row-reverse;
}

.message-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 20px;
  color: #666;
}

.message-avatar svg {
  width: 18px;
  height: 18px;
}

.message-user .message-avatar {
  background-color: #007bff;
  color: #fff;
}

.message-content {
  flex: 1;
  min-width: 0;
}

.message-user .message-content {
  text-align: right;
  flex: 0 0 auto;
  max-width: 75%;
}

.message-text {
  background-color: #fff;
  padding: 12px 16px;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  word-wrap: break-word;
  line-height: 1.6;
  min-height: 20px;
}

.message-user .message-text {
  background-color: #007bff;
  color: #fff;
  display: inline-block;
  width: fit-content;
  max-width: 100%;
}

.message-assistant .message-text {
  background-color: #fff;
  color: #333;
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

