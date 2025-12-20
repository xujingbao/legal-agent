<template>
  <div class="chat-interface">
    <div class="chat-header">
      <div class="header-left">
        <button @click="goBack" class="back-button">
          <FaArrowLeft />
        </button>
        <h2>法律助手</h2>
      </div>
      <div class="header-actions">
        <button @click="$router.push('/cases')" class="icon-button" title="案件列表">
          <FaClipboardList />
        </button>
        <button v-if="caseId" @click="viewCaseDetail" class="icon-button" title="案件详情">
          <FaFileAlt />
        </button>
        <button @click="$router.push('/my')" class="icon-button" title="我的">
          <FaUser />
        </button>
      </div>
    </div>
    <div class="chat-messages" ref="messagesContainer">
      <MessageList
        :messages="messages"
      />
    </div>
    <!-- 推荐问题 - 始终显示在输入框上方 -->
    <div class="suggested-questions-container">
      <div class="suggested-questions">
        <div class="suggested-questions-title">推荐问题</div>
        <div class="questions-grid">
          <button
            v-for="(question, index) in suggestedQuestions"
            :key="index"
            @click="handleSuggestedQuestion(question)"
            class="question-button"
            :disabled="isStreaming"
          >
            {{ question }}
          </button>
        </div>
      </div>
    </div>
    <ChatInput @send="handleSend" :sending="isStreaming" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { FaArrowLeft, FaClipboardList, FaFileAlt, FaUser } from 'vue-icons-plus/fa';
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

// 推荐问题列表
const suggestedQuestions = ref([
  '更新案件记录',
  '生成报告',
  '汇总事件'
]);

// 加载历史消息的函数
const loadHistory = async (caseId) => {
  // 先清空当前消息，确保切换案件时不会显示旧消息
  messages.value = [];
  
  if (!caseId) {
    return;
  }
  
  try {
    // 确保 caseId 是数字类型
    const normalizedCaseId = typeof caseId === 'string' ? parseInt(caseId) : caseId;
    const { history } = await api.getCaseHistory(normalizedCaseId);
    
    // 双重检查：只加载当前案件的历史消息
    messages.value = history
      .filter(h => h.case_id === normalizedCaseId)
      .map(h => ({
        role: h.role,
        content: h.content,
        timestamp: new Date(h.created_at || Date.now())
      }));
    
    // 加载完成后滚动到底部
    scrollToBottom();
  } catch (error) {
    console.error('Failed to load chat history:', error);
    messages.value = [];
  }
};

onMounted(async () => {
  // 初始加载历史对话
  await loadHistory(props.caseId);
});

// 监听 caseId 变化，重新加载历史消息
watch(() => props.caseId, async (newCaseId, oldCaseId) => {
  // 转换为数字进行比较，确保类型一致
  const newId = newCaseId ? (typeof newCaseId === 'string' ? parseInt(newCaseId) : newCaseId) : null;
  const oldId = oldCaseId ? (typeof oldCaseId === 'string' ? parseInt(oldCaseId) : oldCaseId) : null;
  
  if (newId !== oldId) {
    // 取消正在进行的请求
    if (abortStream) {
      abortStream();
      abortStream = null;
    }
    isStreaming.value = false;
    
    // 清空当前消息并加载新的历史消息
    await loadHistory(newId);
  }
}, { immediate: false });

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
  
  // 确保 caseId 正确传递（转换为数字或 null）
  const caseIdToSend = props.caseId ? (typeof props.caseId === 'string' ? parseInt(props.caseId) : props.caseId) : null;
  
  abortStream = api.streamChat(
    { message: text, caseId: caseIdToSend },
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

const goBack = () => {
  // 如果有案件ID，返回案件详情，否则返回案件列表
  if (props.caseId) {
    router.push(`/cases/${props.caseId}`);
  } else {
    router.push('/cases');
  }
};

const viewCaseDetail = () => {
  router.push(`/cases/${props.caseId}`);
};

// 处理推荐问题点击
const handleSuggestedQuestion = (question) => {
  if (isStreaming.value) {
    return;
  }
  handleSend(question);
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

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.back-button {
  width: 36px;
  height: 36px;
  border: none;
  background-color: #f0f0f0;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
  color: #666;
  flex-shrink: 0;
}

.back-button svg {
  width: 18px;
  height: 18px;
}

.back-button:hover {
  background-color: #e0e0e0;
}

.back-button:active {
  background-color: #d0d0d0;
}

.chat-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0;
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
  color: #666;
}

.icon-button svg {
  width: 18px;
  height: 18px;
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

  .header-left {
    gap: 8px;
  }

  .back-button {
    width: 32px;
    height: 32px;
  }

  .back-button svg {
    width: 16px;
    height: 16px;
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

.suggested-questions-container {
  flex-shrink: 0;
  background: linear-gradient(to bottom, #fafbfc 0%, #ffffff 100%);
  border-top: 1px solid #e8eaed;
  padding: 12px 0 0 0;
}

.suggested-questions {
  padding: 0 20px 12px 20px;
  max-width: 800px;
  margin: 0 auto;
}

.suggested-questions-title {
  font-size: 12px;
  color: #8e9297;
  margin-bottom: 10px;
  font-weight: 500;
  letter-spacing: 0.3px;
  text-transform: uppercase;
}

.questions-grid {
  display: flex;
  flex-direction: row;
  gap: 8px;
  flex-wrap: wrap;
}

.question-button {
  padding: 8px 16px;
  background-color: #ffffff;
  border: 1px solid #e1e4e8;
  border-radius: 18px;
  cursor: pointer;
  text-align: center;
  font-size: 13px;
  color: #24292f;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  white-space: nowrap;
  flex-shrink: 0;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  font-weight: 400;
}

.question-button:hover:not(:disabled) {
  background-color: #f6f8fa;
  border-color: #007bff;
  color: #007bff;
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(0, 123, 255, 0.12);
}

.question-button:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.question-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background-color: #f6f8fa;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .suggested-questions {
    padding: 0 16px 10px 16px;
  }

  .suggested-questions-title {
    font-size: 11px;
    margin-bottom: 8px;
  }

  .questions-grid {
    gap: 6px;
  }

  .question-button {
    padding: 7px 14px;
    font-size: 12px;
    border-radius: 16px;
  }
}
</style>

