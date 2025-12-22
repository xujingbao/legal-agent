<template>
  <div class="chat-input-area" ref="chatInputArea">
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
const chatInputArea = ref(null);
const isMobile = ref(false);
const viewportHeight = ref(0);

// 检测是否为移动端
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768;
  viewportHeight.value = window.visualViewport?.height || window.innerHeight;
};

// 监听视口高度变化（虚拟键盘弹出/收起）
const handleViewportResize = () => {
  if (isMobile.value && window.visualViewport) {
    viewportHeight.value = window.visualViewport.height;
    // 更新 CSS 变量，让输入框始终在键盘上方
    if (chatInputArea.value) {
      const availableHeight = window.visualViewport.height;
      const windowHeight = window.innerHeight;
      const keyboardHeight = windowHeight - availableHeight;
      
      // 如果键盘弹出，调整输入框位置
      if (keyboardHeight > 0) {
        // 键盘已弹出，输入框应该固定在视口底部
        chatInputArea.value.style.bottom = '0';
        chatInputArea.value.style.transform = 'translateY(0)';
      } else {
        // 键盘收起，输入框在正常位置
        chatInputArea.value.style.bottom = '0';
        chatInputArea.value.style.transform = 'translateY(0)';
      }
    }
  }
};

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
  if (isMobile.value && textareaRef.value) {
    // 延迟一下，等待虚拟键盘弹出
    setTimeout(() => {
      if (window.visualViewport) {
        viewportHeight.value = window.visualViewport.height;
      }
      // 确保输入框滚动到可见区域
      textareaRef.value?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 300);
  }
};

onMounted(() => {
  checkMobile();
  
  if (textareaRef.value) {
    textareaRef.value.addEventListener('focus', handleFocus);
  }
  
  // 监听视口变化
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleViewportResize);
    window.visualViewport.addEventListener('scroll', handleViewportResize);
  }
  
  // 监听窗口大小变化
  window.addEventListener('resize', checkMobile);
});

onUnmounted(() => {
  if (textareaRef.value) {
    textareaRef.value.removeEventListener('focus', handleFocus);
  }
  
  if (window.visualViewport) {
    window.visualViewport.removeEventListener('resize', handleViewportResize);
    window.visualViewport.removeEventListener('scroll', handleViewportResize);
  }
  
  window.removeEventListener('resize', checkMobile);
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
    /* 在移动端使用固定定位，确保输入框始终在键盘上方 */
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 1000;
    /* 使用视口高度变量，动态调整位置 */
    transform: translateY(0);
    /* 确保输入框在键盘上方 */
    max-width: 100%;
    margin: 0;
    box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.1);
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
