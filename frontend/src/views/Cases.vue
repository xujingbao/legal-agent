<template>
  <div class="cases-page">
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
        @click="viewCase(caseItem.id)"
      >
        <div class="case-header">
          <h3>{{ caseItem.title }}</h3>
          <span :class="['case-status', `status-${caseItem.status}`]">
            {{ caseItem.status }}
          </span>
        </div>
        <div class="case-info">
          <span v-if="caseItem.case_type" class="case-type">{{ caseItem.case_type }}</span>
          <span class="case-date">{{ formatDate(caseItem.created_at) }}</span>
        </div>
        <p v-if="caseItem.background" class="case-background">{{ caseItem.background }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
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
</script>

<style scoped>
.cases-page {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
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
  cursor: pointer;
  transition: box-shadow 0.2s;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.case-item:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.case-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.case-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  flex: 1;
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

/* 移动端适配 */
@media (max-width: 768px) {
  .cases-page {
    padding: 12px;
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
}
</style>
