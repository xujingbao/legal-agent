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
  border-top: 1px solid #e8eaed;
  padding: 16px 20px 20px 20px;
  background: linear-gradient(to bottom, #ffffff 0%, #fafbfc 100%);
  flex-shrink: 0;
  max-width: 800px;
  margin: 0 auto;
  width: 100%;
  box-sizing: border-box;
}

.input-container-wrapper {
  width: 100%;
}

.input-container {
  position: relative;
  background: #ffffff;
  border: 1.5px solid #e1e4e8;
  border-radius: 16px;
  padding: 10px 10px 10px 14px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

.input-container:hover {
  border-color: #d1d5db;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.input-container:focus-within {
  border-color: #007bff;
  box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.08), 0 2px 8px rgba(0, 123, 255, 0.12);
}

.message-input {
  flex: 1;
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

.send-button {
  width: 36px;
  height: 36px;
  padding: 0;
  min-width: 36px;
  flex-shrink: 0;
  background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 6px rgba(0, 123, 255, 0.28), 0 1px 2px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 16px;
}

.send-button:hover:not(:disabled) {
  background: linear-gradient(135deg, #0056b3 0%, #004085 100%);
  box-shadow: 0 4px 12px rgba(0, 123, 255, 0.4), 0 2px 4px rgba(0, 0, 0, 0.12);
  transform: translateY(-1px) scale(1.05);
}

.send-button:active:not(:disabled) {
  transform: translateY(0) scale(1);
  box-shadow: 0 2px 6px rgba(0, 123, 255, 0.28);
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
    padding: 12px 16px 16px 16px;
  }

  .input-container {
    padding: 8px 8px 8px 12px;
    border-radius: 14px;
  }

  .message-input {
    font-size: 16px; /* 防止iOS缩放 */
  }

  .send-button {
    width: 34px;
    height: 34px;
    min-width: 34px;
    font-size: 14px;
  }
}
</style>
