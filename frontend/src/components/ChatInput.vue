<template>
  <div class="chat-input-area">
    <div class="input-container-wrapper">
      <div class="input-container">
        <textarea
          v-model="inputText"
          @keydown.enter.exact.prevent="handleSend"
          @keydown.enter.shift.exact="inputText += '\n'"
          @focus="handleFocus"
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
import { ref, watch, onMounted, onUnmounted } from 'vue';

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

// 移动端：当输入框获得焦点时，确保其可见
const handleFocus = () => {
  if (window.innerWidth <= 768 && textareaRef.value) {
    // 延迟一下，等待虚拟键盘弹出
    setTimeout(() => {
      textareaRef.value?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 300);
  }
};

onMounted(() => {
  if (textareaRef.value) {
    textareaRef.value.addEventListener('focus', handleFocus);
  }
});

onUnmounted(() => {
  if (textareaRef.value) {
    textareaRef.value.removeEventListener('focus', handleFocus);
  }
});
</script>

<style scoped>
.chat-input-area {
  border-top: 1px solid #e9ecef;
  padding: 20px 20px 24px 20px;
  background: linear-gradient(to bottom, #ffffff 0%, #f8f9fa 100%);
  flex-shrink: 0;
  max-width: 800px;
  margin: 0 auto;
  width: 100%;
  box-sizing: border-box;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.02);
}

.input-container-wrapper {
  width: 100%;
}

.input-container {
  position: relative;
  background: #ffffff;
  border: 2px solid #dee2e6;
  border-radius: 20px;
  padding: 12px 12px 12px 16px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.04);
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.input-container:hover {
  border-color: #adb5bd;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.06);
}

.input-container:focus-within {
  border-color: #007bff;
  box-shadow: 0 0 0 4px rgba(0, 123, 255, 0.1), 0 4px 16px rgba(0, 123, 255, 0.15), 0 2px 8px rgba(0, 123, 255, 0.1);
  transform: translateY(-1px);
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
  width: 40px;
  height: 40px;
  padding: 0;
  min-width: 40px;
  flex-shrink: 0;
  background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 3px 8px rgba(0, 123, 255, 0.3), 0 2px 4px rgba(0, 123, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
}

.send-button:hover:not(:disabled) {
  background: linear-gradient(135deg, #0056b3 0%, #004085 100%);
  box-shadow: 0 6px 16px rgba(0, 123, 255, 0.45), 0 3px 8px rgba(0, 123, 255, 0.25);
  transform: translateY(-2px) scale(1.08);
}

.send-button:active:not(:disabled) {
  transform: translateY(-1px) scale(1.05);
  box-shadow: 0 3px 8px rgba(0, 123, 255, 0.3);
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
    padding: 16px 16px calc(20px + env(safe-area-inset-bottom)) 16px;
    /* 添加底部安全区域，防止被浏览器UI遮挡 */
    position: relative;
    z-index: 100;
  }

  .input-container {
    padding: 10px 10px 10px 14px;
    border-radius: 18px;
  }

  .message-input {
    font-size: 16px; /* 防止iOS缩放 */
  }

  .send-button {
    width: 38px;
    height: 38px;
    min-width: 38px;
    font-size: 16px;
  }
}
</style>
