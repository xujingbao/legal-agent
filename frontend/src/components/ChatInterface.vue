<template>
  <div class="chat-interface">
    <div class="chat-header">
      <div class="header-left">
        <button @click="$router.push('/cases')" class="icon-button" title="返回案件列表">
          <FaArrowLeft />
        </button>
      </div>
      <div class="header-center">
        <h2>法律助手</h2>
      </div>
      <div class="header-right">
        <button v-if="caseId" @click="viewCaseDetail" class="icon-button icon-button-detail" title="案件详情">
          <FaInfoCircle />
        </button>
        <button @click="$router.push('/my')" class="icon-button" title="设置">
          <FaCog />
        </button>
      </div>
    </div>
    <div class="chat-messages" ref="messagesContainer">
      <MessageList :messages="messages" />
    </div>
    <div class="chat-bottom">
      <div class="suggested-questions">
        <div class="questions-scroll">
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
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { FaArrowLeft, FaInfoCircle, FaCog } from 'vue-icons-plus/fa';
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
let abortStream = null;

const suggestedQuestions = ref([
  '立案',
  '更新案件记录',
  '生成起诉书',
  '文件审核',
  '案件分析'
]);

const loadHistory = async (caseId) => {
  messages.value = [];

  if (!caseId) return;

  try {
    const normalizedCaseId = typeof caseId === 'string' ? parseInt(caseId) : caseId;
    const { history } = await api.getCaseHistory(normalizedCaseId);

    messages.value = history
      .filter(h => h.case_id === normalizedCaseId)
      .map(h => ({
        role: h.role,
        content: h.content,
        timestamp: new Date(h.created_at || Date.now())
      }));

    scrollToBottom();
  } catch (error) {
    console.error('Failed to load chat history:', error);
    messages.value = [];
  }
};

onMounted(async () => {
  await loadHistory(props.caseId);
});

watch(() => props.caseId, async (newCaseId, oldCaseId) => {
  const newId = newCaseId ? (typeof newCaseId === 'string' ? parseInt(newCaseId) : newCaseId) : null;
  const oldId = oldCaseId ? (typeof oldCaseId === 'string' ? parseInt(oldCaseId) : oldCaseId) : null;

  if (newId !== oldId) {
    if (abortStream) {
      abortStream();
      abortStream = null;
    }
    isStreaming.value = false;
    await loadHistory(newId);
  }
}, { immediate: false });

const handleSend = (text) => {
  if (!text.trim() || isStreaming.value) return;

  if (abortStream) {
    abortStream();
    abortStream = null;
  }

  messages.value.push({ role: 'user', content: text, timestamp: new Date() });

  const aiMessageIndex = messages.value.length;
  messages.value.push({ role: 'assistant', content: '', loading: true, timestamp: new Date() });

  scrollToBottom();
  isStreaming.value = true;

  let contentBuffer = '';
  let updateTimer = null;
  const caseIdToSend = props.caseId ? (typeof props.caseId === 'string' ? parseInt(props.caseId) : props.caseId) : null;

  abortStream = api.streamChat(
    { message: text, caseId: caseIdToSend },
    (textChunk) => {
      if (textChunk) {
        contentBuffer += textChunk;
        if (messages.value[aiMessageIndex]) {
          messages.value[aiMessageIndex].content = contentBuffer;
          messages.value[aiMessageIndex].loading = false;
        }
        if (updateTimer) cancelAnimationFrame(updateTimer);
        updateTimer = requestAnimationFrame(() => nextTick(() => scrollToBottom()));
      }
    },
    (error) => {
      if (messages.value[aiMessageIndex]) {
        messages.value[aiMessageIndex].loading = false;
      }
      let errorMsg = 'AI 聊天失败';
      if (error.message) {
        if (error.message.includes('timeout') || error.message.includes('超时')) {
          errorMsg = '请求超时，AI 响应时间过长，请稍后重试';
        } else if (error.message.includes('登录') || error.message.includes('授权') || error.message.includes('未授权')) {
          errorMsg = '登录已过期，请重新登录';
        } else {
          errorMsg = error.message;
        }
      }
      if (messages.value[aiMessageIndex]) {
        messages.value[aiMessageIndex].content = `❌ ${errorMsg}`;
      }
      isStreaming.value = false;
      abortStream = null;
    },
    () => {
      if (updateTimer) cancelAnimationFrame(updateTimer);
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

function scrollToBottom() {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
}

watch(() => messages.value.length, () => scrollToBottom());

onUnmounted(() => {
  if (abortStream) abortStream();
});

const viewCaseDetail = () => {
  router.push(`/cases/${props.caseId}`);
};

const handleSuggestedQuestion = (question) => {
  if (isStreaming.value) return;
  if (question === '文件审核') {
    if (fileInputRef.value) fileInputRef.value.click();
  } else {
    handleSend(question);
  }
};

const handleFileSelect = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';

  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    alert('文件大小不能超过10MB');
    return;
  }

  messages.value.push({
    role: 'user',
    content: `上传文件进行审核：${file.name} (${(file.size / 1024).toFixed(2)} KB)`,
    timestamp: new Date()
  });
  scrollToBottom();

  try {
    let fileContent = '';
    const fileType = file.type || '';

    if (fileType.startsWith('text/') || file.name.endsWith('.txt')) {
      fileContent = await file.text();
    } else if (fileType === 'application/pdf' || file.name.endsWith('.pdf')) {
      fileContent = `[PDF文件: ${file.name}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：PDF文件需要先转换为文本格式才能进行审核。`;
    } else if (fileType.includes('word') || file.name.endsWith('.doc') || file.name.endsWith('.docx')) {
      fileContent = `[Word文件: ${file.name}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：Word文件需要先转换为文本格式才能进行审核。`;
    } else if (fileType.startsWith('image/')) {
      fileContent = `[图片文件: ${file.name}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：图片文件需要OCR识别后才能进行审核。`;
    } else {
      fileContent = `[文件: ${file.name}，类型: ${fileType || '未知'}，大小: ${(file.size / 1024).toFixed(2)} KB]\n\n注意：此文件类型暂不支持直接审核。`;
    }

    const reviewMessage = `请审核以下文件内容：\n\n文件名：${file.name}\n文件大小：${(file.size / 1024).toFixed(2)} KB\n\n文件内容：\n${fileContent}`;

    const aiMessageIndex = messages.value.length;
    messages.value.push({ role: 'assistant', content: '', loading: true, timestamp: new Date() });
    scrollToBottom();
    isStreaming.value = true;

    let contentBuffer = '';
    let updateTimer = null;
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
          if (updateTimer) cancelAnimationFrame(updateTimer);
          updateTimer = requestAnimationFrame(() => nextTick(() => scrollToBottom()));
        }
      },
      (error) => {
        if (messages.value[aiMessageIndex]) messages.value[aiMessageIndex].loading = false;
        if (messages.value[aiMessageIndex]) {
          messages.value[aiMessageIndex].content = `❌ ${error.message || '文件审核失败'}`;
        }
        isStreaming.value = false;
        abortStream = null;
      },
      () => {
        if (updateTimer) cancelAnimationFrame(updateTimer);
        if (messages.value[aiMessageIndex] && contentBuffer) {
          messages.value[aiMessageIndex].content = contentBuffer;
        }
        if (messages.value[aiMessageIndex]) messages.value[aiMessageIndex].loading = false;
        isStreaming.value = false;
        abortStream = null;
        contentBuffer = '';
        scrollToBottom();
      }
    );
  } catch (error) {
    console.error('文件读取失败:', error);
    messages.value.push({ role: 'assistant', content: `❌ 文件读取失败: ${error.message}`, timestamp: new Date() });
    scrollToBottom();
  }
};
</script>

<style scoped>
/*
 * Layout: pure flexbox, no position:fixed.
 *   .chat-interface  (column, 100dvh)
 *     .chat-header   (shrink: 0)
 *     .chat-messages  (flex: 1, overflow-y scroll)
 *     .chat-bottom    (shrink: 0)
 *       .suggested-questions
 *       ChatInput
 */

.chat-interface {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  background: linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%);
  overflow: hidden;
}

/* ── Header (3-column: back | title | actions) ── */
.chat-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: linear-gradient(to bottom, #ffffff 0%, #fafbfc 100%);
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  flex-shrink: 0;
  z-index: 10;
}

.header-left,
.header-right {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 44px;
}

.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}

.chat-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: #212529;
  margin: 0;
  letter-spacing: -0.3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.icon-button {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  border-radius: 10px;
  cursor: pointer;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  -webkit-tap-highlight-color: transparent;
  color: #495057;
}

.icon-button svg {
  width: 18px;
  height: 18px;
}

.icon-button:hover {
  background: rgba(0, 0, 0, 0.06);
  color: #212529;
}

.icon-button:active {
  background: rgba(0, 0, 0, 0.1);
  transform: scale(0.92);
}

.icon-button-detail {
  color: #f57c00;
}

.icon-button-detail:hover {
  background: rgba(245, 124, 0, 0.1);
  color: #e65100;
}

/* ── Messages area (scrollable) ── */
.chat-messages {
  flex: 1;
  min-height: 0; /* critical for flex child to shrink properly */
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 20px 0 12px 0;
}

/* ── Bottom area (suggested questions + input) ── */
.chat-bottom {
  flex-shrink: 0;
  border-top: 1px solid #e9ecef;
  background: linear-gradient(to bottom, #f8f9fa 0%, #ffffff 100%);
  padding-bottom: env(safe-area-inset-bottom);
}

.suggested-questions {
  padding: 12px 20px 0 20px;
  max-width: 800px;
  margin: 0 auto;
}

.questions-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.questions-scroll::-webkit-scrollbar {
  display: none;
}

.question-button {
  padding: 8px 16px;
  background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
  border: 1.5px solid #dee2e6;
  border-radius: 20px;
  cursor: pointer;
  text-align: center;
  font-size: 13px;
  color: #495057;
  transition: background-color 0.15s, border-color 0.15s, color 0.15s;
  white-space: nowrap;
  flex: 0 0 auto;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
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

/* ── Mobile ── */
@media (max-width: 768px) {
  .chat-header {
    padding: 8px 8px;
    padding-top: calc(8px + env(safe-area-inset-top));
  }

  .chat-header h2 {
    font-size: 16px;
  }

  .icon-button {
    width: 32px;
    height: 32px;
    font-size: 15px;
  }

  .icon-button svg {
    width: 16px;
    height: 16px;
  }

  .header-left,
  .header-right {
    min-width: 36px;
    gap: 4px;
  }

  .suggested-questions {
    padding: 10px 12px 0 12px;
  }

  .questions-scroll {
    gap: 6px;
  }

  .question-button {
    padding: 7px 12px;
    font-size: 12px;
    border-radius: 18px;
  }
}
</style>
