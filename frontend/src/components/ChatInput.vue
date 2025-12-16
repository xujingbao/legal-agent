<template>
  <div class="chat-input-area">
    <div class="input-container-wrapper">
      <div class="input-container">
        <textarea
          v-model="inputText"
          @keydown.enter.exact.prevent="handleSend"
          @keydown.enter.shift.exact="inputText += '\n'"
          placeholder="给 AI 发送消息..."
          rows="1"
          ref="textareaRef"
          class="message-input"
          :disabled="sending"
          maxlength="2000"
        ></textarea>
        <div class="input-actions">
          <div class="action-buttons">
            <button
              type="button"
              @click="handleSend"
              :disabled="!inputText.trim() || sending"
              class="send-button"
              :class="{ 'is-loading': sending }"
              title="发送"
            >
              <span v-if="sending" class="loading-spinner"></span>
              <span v-else class="send-icon">➤</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  sending: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['send']);

const inputText = ref('');
const textareaRef = ref(null);

const handleSend = () => {
  if (!inputText.value.trim() || props.sending) return;
  
  emit('send', inputText.value.trim());
  inputText.value = '';
  
  // 重置textarea高度
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto';
  }
};

watch(inputText, () => {
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto';
    textareaRef.value.style.height = `${Math.min(textareaRef.value.scrollHeight, 120)}px`;
  }
});
</script>

<style scoped>
.chat-input-area {
  border-top: 1px solid #e0e0e0;
  padding: 16px 20px;
  background-color: #fff;
  flex-shrink: 0;
}

.input-container-wrapper {
  width: 100%;
}

.input-container {
  position: relative;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  padding: 12px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.input-container:hover {
  border-color: #c0c4cc;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.input-container:focus-within {
  border-color: #007bff;
  box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1), 0 2px 8px rgba(0, 123, 255, 0.08);
}

.message-input {
  width: 100%;
  border: none;
  background: transparent;
  border-radius: 0;
  resize: none;
  padding: 8px 0;
  font-size: 14px;
  line-height: 1.6;
  min-height: 24px;
  max-height: 120px;
  background: transparent;
  color: #303133;
  box-shadow: none;
  outline: none;
  font-family: inherit;
}

.message-input::placeholder {
  color: #a8abb2;
  font-size: 14px;
}

.message-input:hover:not(:disabled) {
  border: none;
  box-shadow: none;
}

.message-input:focus {
  border: none;
  box-shadow: none;
  outline: none;
}

.message-input:disabled {
  background: transparent;
  cursor: not-allowed;
  opacity: 0.6;
}

.input-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #e0e0e0;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.send-button {
  width: 36px;
  height: 36px;
  padding: 0;
  min-width: auto;
  background: #007bff;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 6px rgba(0, 123, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 16px;
}

.send-button:hover:not(:disabled) {
  background: #0056b3;
  box-shadow: 0 4px 12px rgba(0, 123, 255, 0.35);
  transform: translateY(-1px);
}

.send-button:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 2px 6px rgba(0, 123, 255, 0.25);
}

.send-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}

.send-button.is-loading {
  cursor: wait;
}

.send-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .chat-input-area {
    padding: 12px 16px;
  }

  .input-container {
    padding: 10px;
  }

  .message-input {
    font-size: 16px; /* 防止iOS缩放 */
  }

  .send-button {
    width: 32px;
    height: 32px;
    font-size: 14px;
  }
}
</style>
