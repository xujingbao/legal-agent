<template>
  <div class="cases-page">
    <div class="watermark">法律助手</div>
    <div class="page-header">
      <h1>案件列表</h1>
      <button @click="goToChat" class="new-case-button">+ 新建对话</button>
    </div>
    <div class="cases-list">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="cases.length === 0" class="empty">暂无案件</div>
      <div
        v-else
        v-for="caseItem in cases"
        :key="caseItem.id"
        class="case-item"
      >
        <div class="case-content" @click="viewCase(caseItem.id)">
          <div class="case-header">
            <h3>{{ caseItem.title }}</h3>
            <span :class="['case-status', `status-${caseItem.status}`]">
              {{ caseItem.status }}
            </span>
            <button 
              @click.stop="handleDelete(caseItem.id)" 
              class="delete-button"
              title="删除案件"
            >
              <FaTrash />
            </button>
          </div>
          <div class="case-info">
            <span v-if="caseItem.case_type" class="case-type">{{ caseItem.case_type }}</span>
            <span class="case-date">{{ formatDate(caseItem.created_at) }}</span>
          </div>
          <p v-if="caseItem.background" class="case-background">{{ caseItem.background }}</p>
          <div v-if="caseItem._completeness != null" class="case-completeness">
            <div class="mini-progress-bar">
              <div 
                class="mini-progress-fill" 
                :style="{ width: caseItem._completeness + '%' }"
                :class="getCompletenessClass(caseItem._completeness)"
              ></div>
            </div>
            <span class="completeness-text" :class="getCompletenessClass(caseItem._completeness)">
              {{ caseItem._completeness }}%
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { FaTrash } from 'vue-icons-plus/fa';
import api from '../api';

const router = useRouter();
const cases = ref([]);
const loading = ref(true);

onMounted(async () => {
  await loadCases();
});

const loadCases = async () => {
  try {
    loading.value = true;
    const { cases: caseList } = await api.getCases();
    cases.value = caseList;
    
    // 异步加载每个案件的完整度
    for (const c of cases.value) {
      api.getCaseCompleteness(c.id).then(({ completeness }) => {
        c._completeness = completeness.score;
      }).catch(() => {});
    }
  } catch (error) {
    console.error('Failed to load cases:', error);
  } finally {
    loading.value = false;
  }
};

const viewCase = (id) => {
  router.push(`/cases/${id}`);
};

const goToChat = () => {
  router.push('/chat');
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN');
};

const getCompletenessClass = (score) => {
  if (score >= 80) return 'level-high';
  if (score >= 50) return 'level-medium';
  return 'level-low';
};

const handleDelete = async (id) => {
  if (!confirm('确定要删除这个案件吗？删除后无法恢复。')) {
    return;
  }
  
  try {
    await api.deleteCase(id);
    await loadCases();
  } catch (error) {
    console.error('Failed to delete case:', error);
    alert('删除失败：' + (error.response?.data?.error || error.message));
  }
};
</script>

<style scoped>
.cases-page {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f5f5;
  position: relative;
  overflow: hidden;
}

.watermark {
  position: absolute;
  bottom: 20%;
  left: 50%;
  transform: translateX(-50%);
  font-size: 120px;
  font-weight: 300;
  color: rgba(0, 123, 255, 0.06);
  pointer-events: none;
  user-select: none;
  white-space: nowrap;
  z-index: 0;
  letter-spacing: 20px;
  opacity: 0.5;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  position: relative;
  z-index: 1;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
}

.new-case-button {
  padding: 10px 20px;
  background-color: #007bff;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.new-case-button:hover {
  background-color: #0056b3;
}

.cases-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: relative;
  z-index: 1;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #999;
}

.case-item {
  background-color: #fff;
  border-radius: 12px;
  padding: 20px;
  transition: box-shadow 0.2s;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.case-item:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.case-content {
  cursor: pointer;
}

.case-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  gap: 12px;
}

.case-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  flex: 1;
  margin: 0;
}

.case-status {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-进行中 {
  background-color: #e3f2fd;
  color: #1976d2;
}

.status-已完成 {
  background-color: #e8f5e9;
  color: #388e3c;
}

.case-info {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #666;
}

.case-type {
  padding: 2px 8px;
  background-color: #f0f0f0;
  border-radius: 4px;
}

.case-background {
  color: #666;
  font-size: 14px;
  line-height: 1.6;
  margin-top: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.case-completeness {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.mini-progress-bar {
  flex: 1;
  height: 4px;
  background-color: #e0e0e0;
  border-radius: 2px;
  overflow: hidden;
  max-width: 120px;
}

.mini-progress-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.6s ease;
}

.mini-progress-fill.level-high { background-color: #388e3c; }
.mini-progress-fill.level-medium { background-color: #f57c00; }
.mini-progress-fill.level-low { background-color: #d32f2f; }

.completeness-text {
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}

.completeness-text.level-high { color: #388e3c; }
.completeness-text.level-medium { color: #f57c00; }
.completeness-text.level-low { color: #d32f2f; }

.delete-button {
  background: none;
  border: none;
  cursor: pointer;
  padding: 6px;
  border-radius: 6px;
  transition: all 0.2s;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  width: 28px;
  height: 28px;
  line-height: 1;
}

.delete-button svg {
  width: 16px;
  height: 16px;
}

.delete-button:hover {
  background-color: #fee;
  color: #dc3545;
}

.delete-button:active {
  background-color: #fdd;
  transform: scale(0.95);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .cases-page {
    padding: 12px;
  }

  .watermark {
    font-size: 60px;
    letter-spacing: 8px;
    bottom: 15%;
  }

  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .page-header h1 {
    font-size: 20px;
  }

  .new-case-button {
    width: 100%;
  }

  .case-item {
    padding: 16px;
  }

  .case-header {
    gap: 8px;
  }

  .delete-button {
    width: 24px;
    height: 24px;
    padding: 4px;
  }
}
</style>
