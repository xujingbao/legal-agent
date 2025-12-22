<template>
  <div class="chat-interface">
    <div class="chat-header">
      <div class="header-left">
        <h2>法律助手</h2>
      </div>
      <div class="header-actions">
        <button @click="$router.push('/cases')" class="icon-button icon-button-list" title="案件列表">
          <FaList />
        </button>
        <button v-if="caseId" @click="viewCaseDetail" class="icon-button icon-button-detail" title="案件详情">
          <FaInfoCircle />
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
    <div class="suggested-questions-container" ref="suggestedQuestionsRef" :style="suggestedQuestionsStyle">
      <div class="suggested-questions">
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
    <!-- 隐藏的文件输入 -->
    <input
      ref="fileInputRef"
      type="file"
      accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
      style="display: none"
      @change="handleFileSelect"
    />
    <ChatInput @send="handleSend" :sending="isStreaming" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { FaList, FaInfoCircle, FaUser } from 'vue-icons-plus/fa';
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
const fileInputRef = ref(null);
const suggestedQuestionsRef = ref(null);
let abortStream = null;

// 推荐问题列表
const suggestedQuestions = ref([
  '立案',
  '更新案件记录',
  '生成起诉书',
  '文件审核',
  '案件分析'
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

// 计算推荐问题区域的样式（移动端动态定位）
const suggestedQuestionsStyle = ref({});
let resizeObserver = null;

// 更新推荐问题区域位置
const updateSuggestedQuestionsPosition = () => {
  if (window.innerWidth <= 768) {
    // 查找输入框元素
    const chatInputArea = document.querySelector('.chat-input-area');
    if (chatInputArea && suggestedQuestionsRef.value) {
      const inputHeight = chatInputArea.offsetHeight;
      suggestedQuestionsStyle.value = {
        bottom: `${inputHeight}px`
      };
    }
  } else {
    suggestedQuestionsStyle.value = {};
  }
};

onMounted(async () => {
  // 初始加载历史对话
  await loadHistory(props.caseId);
  
  // 更新推荐问题位置
  await nextTick();
  updateSuggestedQuestionsPosition();
  
  // 使用 ResizeObserver 监听输入框高度变化
  const chatInputArea = document.querySelector('.chat-input-area');
  if (chatInputArea && window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      updateSuggestedQuestionsPosition();
    });
    resizeObserver.observe(chatInputArea);
  }
  
  // 监听窗口大小变化和视口变化
  window.addEventListener('resize', updateSuggestedQuestionsPosition);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', updateSuggestedQuestionsPosition);
  }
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
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
  window.removeEventListener('resize', updateSuggestedQuestionsPosition);
  if (window.visualViewport) {
    window.visualViewport.removeEventListener('resize', updateSuggestedQuestionsPosition);
  }
});

const viewCaseDetail = () => {
  router.push(`/cases/${props.caseId}`);
};

// 处理推荐问题点击
const handleSuggestedQuestion = (question) => {
  if (isStreaming.value) {
    return;
  }
  
  // 如果是"文件审核"，触发文件选择
  if (question === '文件审核') {
    if (fileInputRef.value) {
      fileInputRef.value.click();
    }
  } else {
    handleSend(question);
  }
};

// 处理文件选择
const handleFileSelect = async (event) => {
  const file = event.target.files[0];
  if (!file) {
    return;
  }
  
  // 重置文件输入
  event.target.value = '';
  
  // 检查文件大小（限制为10MB）
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    alert('文件大小不能超过10MB');
    return;
  }
  
  // 添加用户消息，显示文件信息
  messages.value.push({
    role: 'user',
    content: `上传文件进行审核：${file.name} (${(file.size / 1024).toFixed(2)} KB)`,
    timestamp: new Date()
  });
  
  scrollToBottom();
  
  // 读取文件内容
  try {
    let fileContent = '';
    const fileType = file.type || '';
    
    // 如果是文本文件，直接读取文本内容
    if (fileType.startsWith('text/') || file.name.endsWith('.txt')) {
      fileContent = await file.text();
    } else if (fileType === 'application/pdf' || file.name.endsWith('.pdf')) {
      // PDF文件，提示用户需要转换为文本
      fileContent = `[PDF文件: ${file.name}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：PDF文件需要先转换为文本格式才能进行审核。`;
    } else if (fileType.includes('word') || file.name.endsWith('.doc') || file.name.endsWith('.docx')) {
      // Word文件，提示用户需要转换为文本
      fileContent = `[Word文件: ${file.name}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：Word文件需要先转换为文本格式才能进行审核。`;
    } else if (fileType.startsWith('image/')) {
      // 图片文件，提示用户
      fileContent = `[图片文件: ${file.name}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：图片文件需要OCR识别后才能进行审核。`;
    } else {
      // 其他文件类型
      fileContent = `[文件: ${file.name}，类型: ${fileType || '未知'}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：此文件类型暂不支持直接审核。`;
    }
    
    // 发送文件审核请求
    const reviewMessage = `请审核以下文件内容：\n\n文件名：${file.name}\n文件大小：${(file.size / 1024).toFixed(2)} KB\n\n文件内容：\n${fileContent}`;
    
    // 添加 AI 消息占位符
    const aiMessageIndex = messages.value.length;
    messages.value.push({
      role: 'assistant',
      content: '',
      loading: true,
      timestamp: new Date()
    });
    
    scrollToBottom();
    isStreaming.value = true;
    
    // 用于累积内容的缓冲区
    let contentBuffer = '';
    let updateTimer = null;
    
    // 确保 caseId 正确传递
    const caseIdToSend = props.caseId ? (typeof props.caseId === 'string' ? parseInt(props.caseId) : props.caseId) : null;
    
    abortStream = api.streamChat(
      { message: reviewMessage, caseId: caseIdToSend },
      (textChunk) => {
        if (textChunk) {
          contentBuffer += textChunk;
          
          if (messages.value[aiMessageIndex]) {
            messages.value[aiMessageIndex].content = contentBuffer;
            messages.value[aiMessageIndex].loading = false;
          }
          
          if (updateTimer) {
            cancelAnimationFrame(updateTimer);
          }
          updateTimer = requestAnimationFrame(() => {
            nextTick(() => scrollToBottom());
          });
        }
      },
      (error) => {
        if (messages.value[aiMessageIndex]) {
          messages.value[aiMessageIndex].loading = false;
        }
        
        let errorMsg = '文件审核失败';
        if (error.message) {
          errorMsg = error.message;
        }
        
        if (messages.value[aiMessageIndex]) {
          messages.value[aiMessageIndex].content = `❌ ${errorMsg}`;
        }
        
        isStreaming.value = false;
        abortStream = null;
      },
      () => {
        if (updateTimer) {
          cancelAnimationFrame(updateTimer);
        }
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
  } catch (error) {
    console.error('文件读取失败:', error);
    messages.value.push({
      role: 'assistant',
      content: `❌ 文件读取失败: ${error.message}`,
      timestamp: new Date()
    });
    scrollToBottom();
  }
};
</script>

<style scoped>
.chat-interface {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh; /* 使用动态视口高度，适配移动浏览器 */
  background: linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%);
  max-width: 100%;
  overflow: hidden;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  background: linear-gradient(to bottom, #ffffff 0%, #fafbfc 100%);
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  flex-shrink: 0;
  backdrop-filter: blur(10px);
}

.header-left {
  display: flex;
  align-items: center;
  flex: 1;
}

.chat-header h2 {
  font-size: 20px;
  font-weight: 600;
  color: #212529;
  margin: 0;
  letter-spacing: -0.3px;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.icon-button {
  width: 38px;
  height: 38px;
  border: none;
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  border-radius: 10px;
  cursor: pointer;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  -webkit-tap-highlight-color: transparent;
  color: #495057;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.icon-button svg {
  width: 18px;
  height: 18px;
}

.icon-button:hover {
  background: linear-gradient(135deg, #e9ecef 0%, #dee2e6 100%);
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
}

.icon-button:active {
  transform: translateY(0);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

/* 列表图标特殊样式 - 蓝色背景，更明显的列表图标 */
.icon-button-list {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  color: #1976d2;
  box-shadow: 0 2px 6px rgba(25, 118, 210, 0.2);
}

.icon-button-list:hover {
  background: linear-gradient(135deg, #bbdefb 0%, #90caf9 100%);
  color: #1565c0;
  box-shadow: 0 4px 10px rgba(25, 118, 210, 0.3);
}

/* 详情图标特殊样式 - 橙色背景，更明显的信息图标 */
.icon-button-detail {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  color: #f57c00;
  box-shadow: 0 2px 6px rgba(245, 124, 0, 0.2);
}

.icon-button-detail:hover {
  background: linear-gradient(135deg, #ffe0b2 0%, #ffcc80 100%);
  color: #e65100;
  box-shadow: 0 4px 10px rgba(245, 124, 0, 0.3);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .chat-interface {
    /* 确保在移动端使用正确的视口高度 */
    min-height: 100vh;
    min-height: 100dvh;
    /* 为固定定位的输入框预留空间 */
    padding-bottom: 0;
  }

  .chat-header {
    padding: 10px 12px;
    padding-top: calc(10px + env(safe-area-inset-top));
  }

  .header-left {
    gap: 8px;
  }

  .chat-header h2 {
    font-size: 16px;
  }

  .icon-button {
    width: 32px;
    height: 32px;
    font-size: 16px;
  }

  .chat-messages {
    padding: 16px 0 8px 0;
    /* 为固定定位的输入框和推荐问题预留空间 */
    padding-bottom: calc(180px + env(safe-area-inset-bottom));
  }

  .suggested-questions-container {
    /* 在移动端也使用固定定位，确保在输入框上方，紧挨着输入框 */
    position: fixed;
    /* bottom 值由 JavaScript 动态计算，确保紧挨着输入框 */
    left: 0;
    right: 0;
    z-index: 999;
    max-width: 100%;
    margin: 0;
    background: linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%);
    box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.05);
    /* 移除底部 padding，让推荐问题紧挨着输入框 */
    padding-bottom: 0;
  }
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  padding: 20px 0 12px 0;
  position: relative;
  z-index: 1;
  min-height: 0; /* 确保 flex 子元素可以正确收缩 */
}

.suggested-questions-container {
  flex-shrink: 0;
  background: linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%);
  border-top: 1px solid #e9ecef;
  padding: 20px 0 16px 0;
  position: relative;
  z-index: 10;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.02);
}

.suggested-questions {
  padding: 0 20px 0 20px;
  max-width: 800px;
  margin: 0 auto;
}

.questions-grid {
  display: flex;
  flex-direction: row;
  gap: 8px;
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  width: 100%;
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */
}

.questions-grid::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Opera */
}

.question-button {
  padding: 10px 16px;
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
  border: 1.5px solid #dee2e6;
  border-radius: 20px;
  cursor: pointer;
  text-align: center;
  font-size: 13px;
  color: #495057;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  white-space: nowrap;
  flex: 0 0 auto;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04);
  font-weight: 500;
}

.question-button:hover:not(:disabled) {
  background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
  border-color: #007bff;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 123, 255, 0.2);
}

.question-button:active:not(:disabled) {
  box-shadow: 0 1px 3px rgba(0, 123, 255, 0.15);
}

.question-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #f8f9fa;
  border-color: #e9ecef;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .suggested-questions-container {
    padding: 12px 0 0 0;
    /* 移除底部 padding，让推荐问题紧挨着输入框 */
  }

  .suggested-questions {
    padding: 0 16px 0 16px;
    max-width: 100%;
  }

  .questions-grid {
    gap: 6px;
  }

  .question-button {
    padding: 8px 12px;
    font-size: 12px;
    border-radius: 18px;
  }
}
</style>

