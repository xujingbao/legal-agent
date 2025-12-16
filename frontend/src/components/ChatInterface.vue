<template>
  <div class="chat-interface">
    <div class="chat-header">
      <h2>法律助手</h2>
      <div class="header-actions">
        <button @click="$router.push('/cases')" class="icon-button">📋</button>
        <button v-if="caseId" @click="viewCaseDetail" class="icon-button">📄</button>
      </div>
    </div>
    <div class="chat-messages" ref="messagesContainer">
      <MessageList
        :messages="messages"
      />
    </div>
    <ChatInput @send="handleSend" :sending="isStreaming" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MessageList from './MessageList.vue';
import ChatInput from './ChatInput.vue';
import api from '../api';

const route = useRoute();
const router = useRouter();

const props = defineProps({
  caseId: {
    type: [Number, String],
    default: null
  }
});

const messages = ref([]);
const isStreaming = ref(false);
const messagesContainer = ref(null);
let abortStream = null;

onMounted(async () => {
  // 如果有案件ID，加载历史对话
  if (props.caseId) {
    try {
      const { history } = await api.getCaseHistory(props.caseId);
      messages.value = history.map(h => ({
        role: h.role,
        content: h.content,
        timestamp: new Date(h.created_at || Date.now())
      }));
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  }
});

const handleSend = (text) => {
  if (!text.trim()) {
    return;
  }
  
  if (isStreaming.value) {
    return;
  }
  
  // 取消之前的请求
  if (abortStream) {
    abortStream();
    abortStream = null;
  }
  
  // 添加用户消息
  messages.value.push({
    role: 'user',
    content: text,
    timestamp: new Date()
  });
  
  // 添加 AI 消息占位符（正在加载）
  const aiMessageIndex = messages.value.length;
  messages.value.push({
    role: 'assistant',
    content: '',
    loading: true,
    timestamp: new Date()
  });
  
  // 滚动到底部
  scrollToBottom();
  
  isStreaming.value = true;
  
  // 用于累积内容的缓冲区
  let contentBuffer = '';
  let updateTimer = null;
  
  abortStream = api.streamChat(
    { message: text, caseId: props.caseId },
    (textChunk) => {
      // 立即累积内容到缓冲区
      if (textChunk) {
        contentBuffer += textChunk;
        
        // 立即更新内容，让 markstream-vue 的 typewriter 效果逐字显示
        // 根据文档，应该立即更新，让 typewriter 来处理逐字显示效果
        if (messages.value[aiMessageIndex]) {
          messages.value[aiMessageIndex].content = contentBuffer;
          messages.value[aiMessageIndex].loading = false;
        }
        
        // 使用 requestAnimationFrame 优化滚动，避免频繁滚动
        if (updateTimer) {
          cancelAnimationFrame(updateTimer);
        }
        updateTimer = requestAnimationFrame(() => {
          nextTick(() => scrollToBottom());
        });
      }
    },
    (error) => {
      // 移除加载中的消息
      if (messages.value[aiMessageIndex]) {
        messages.value[aiMessageIndex].loading = false;
      }
      
      let errorMsg = 'AI 聊天失败';
      if (error.message) {
        if (error.message.includes('timeout') || error.message.includes('超时')) {
          errorMsg = '请求超时，AI 响应时间过长，请稍后重试';
        } else if (error.message.includes('登录') || error.message.includes('授权') || error.message.includes('未授权')) {
          errorMsg = '登录已过期，请重新登录';
        } else if (error.message.includes('API Key') || error.message.includes('无效') || error.message.includes('过期')) {
          errorMsg = error.message;
        } else {
          errorMsg = error.message;
        }
      }
      
      // 更新错误消息
      if (messages.value[aiMessageIndex]) {
        messages.value[aiMessageIndex].content = `❌ ${errorMsg}`;
      }
      
      isStreaming.value = false;
      abortStream = null;
    },
    () => {
      // 完成时移除加载状态
      if (updateTimer) {
        cancelAnimationFrame(updateTimer);
      }
      // 确保最终内容已更新
      if (messages.value[aiMessageIndex] && contentBuffer) {
        messages.value[aiMessageIndex].content = contentBuffer;
      }
      if (messages.value[aiMessageIndex]) {
        messages.value[aiMessageIndex].loading = false;
      }
      isStreaming.value = false;
      abortStream = null;
      contentBuffer = '';
      scrollToBottom();
    }
  );
};

// 滚动到底部
function scrollToBottom() {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
}

// 监听消息变化，自动滚动
watch(() => messages.value.length, () => {
  scrollToBottom();
});

// 组件卸载时清理
onUnmounted(() => {
  if (abortStream) {
    abortStream();
  }
});

const viewCaseDetail = () => {
  router.push(`/cases/${props.caseId}`);
};
</script>

<style scoped>
.chat-interface {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f5f5;
  max-width: 100%;
  overflow: hidden;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: #fff;
  border-bottom: 1px solid #e0e0e0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
}

.chat-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.icon-button {
  width: 36px;
  height: 36px;
  border: none;
  background-color: #f0f0f0;
  border-radius: 8px;
  cursor: pointer;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
  -webkit-tap-highlight-color: transparent;
}

.icon-button:hover {
  background-color: #e0e0e0;
}

.icon-button:active {
  background-color: #d0d0d0;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .chat-header {
    padding: 10px 12px;
  }

  .chat-header h2 {
    font-size: 16px;
  }

  .icon-button {
    width: 32px;
    height: 32px;
    font-size: 16px;
  }
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  padding: 0;
}
</style>

