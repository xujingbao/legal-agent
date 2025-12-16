<template>
  <div class="case-detail-page">
    <div class="page-header">
      <button @click="$router.back()" class="back-button">← 返回</button>
      <h1>案件详情</h1>
      <button @click="goToChat" class="chat-button">💬 继续对话</button>
    </div>
    
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="caseData" class="case-content">
      <div class="case-info-card">
        <h2>{{ caseData.title }}</h2>
        <div class="info-row">
          <span class="label">案件类型：</span>
          <span>{{ caseData.case_type || '未设置' }}</span>
        </div>
        <div class="info-row">
          <span class="label">状态：</span>
          <span :class="['status', `status-${caseData.status}`]">{{ caseData.status }}</span>
        </div>
        <div class="info-row">
          <span class="label">创建时间：</span>
          <span>{{ formatDate(caseData.created_at) }}</span>
        </div>
        <div v-if="caseData.background" class="info-section">
          <h3>案件背景</h3>
          <p>{{ caseData.background }}</p>
        </div>
        <div v-if="caseData.case_details" class="info-section">
          <h3>案件经过</h3>
          <p>{{ caseData.case_details }}</p>
        </div>
        <div v-if="caseData.parties_info && caseData.parties_info.length > 0" class="info-section">
          <h3>当事人信息</h3>
          <div v-for="(party, index) in caseData.parties_info" :key="index" class="party-item">
            <pre>{{ JSON.stringify(party, null, 2) }}</pre>
          </div>
        </div>
        <div v-if="caseData.evidence_list && caseData.evidence_list.length > 0" class="info-section">
          <h3>证据清单</h3>
          <div v-for="(evidence, index) in caseData.evidence_list" :key="index" class="evidence-item">
            <pre>{{ JSON.stringify(evidence, null, 2) }}</pre>
          </div>
        </div>
      </div>

      <div class="documents-section">
        <h2>诉讼材料</h2>
        <div v-if="documents.length === 0" class="empty">暂无材料</div>
        <div v-else class="documents-list">
          <div
            v-for="doc in documents"
            :key="doc.id"
            class="document-item"
            @click="viewDocument(doc.id)"
          >
            <div class="doc-header">
              <h4>{{ doc.title || doc.doc_type }}</h4>
              <span class="doc-version">v{{ doc.version }}</span>
            </div>
            <div class="doc-info">
              <span class="doc-type">{{ doc.doc_type }}</span>
              <span class="doc-date">{{ formatDate(doc.created_at) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../api';

const route = useRoute();
const router = useRouter();

const caseData = ref(null);
const documents = ref([]);
const loading = ref(true);

onMounted(async () => {
  await loadCaseDetail();
  await loadDocuments();
});

const loadCaseDetail = async () => {
  try {
    loading.value = true;
    const { case: caseItem } = await api.getCase(route.params.id);
    caseData.value = caseItem;
  } catch (error) {
    console.error('Failed to load case:', error);
  } finally {
    loading.value = false;
  }
};

const loadDocuments = async () => {
  try {
    const { documents: docs } = await api.getCaseDocuments(route.params.id);
    documents.value = docs;
  } catch (error) {
    console.error('Failed to load documents:', error);
  }
};

const goToChat = () => {
  router.push(`/chat/${route.params.id}`);
};

const viewDocument = (docId) => {
  // 可以打开文档详情或在新窗口显示
  window.open(`/api/documents/${docId}`, '_blank');
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN');
};
</script>

<style scoped>
.case-detail-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.back-button, .chat-button {
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.back-button {
  background-color: #f0f0f0;
  color: #333;
}

.chat-button {
  background-color: #007bff;
  color: #fff;
  margin-left: auto;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  flex: 1;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #999;
}

.case-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.case-info-card {
  background-color: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.case-info-card h2 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #333;
}

.info-row {
  display: flex;
  margin-bottom: 12px;
  font-size: 14px;
}

.label {
  font-weight: 500;
  color: #666;
  min-width: 100px;
}

.status {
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

.info-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #e0e0e0;
}

.info-section h3 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #333;
}

.info-section p {
  color: #666;
  line-height: 1.6;
  white-space: pre-wrap;
}

.party-item, .evidence-item {
  margin-top: 12px;
  padding: 12px;
  background-color: #f9f9f9;
  border-radius: 8px;
}

.party-item pre, .evidence-item pre {
  margin: 0;
  font-size: 12px;
  color: #666;
}

.documents-section {
  background-color: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.documents-section h2 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #333;
}

.empty {
  text-align: center;
  padding: 40px;
  color: #999;
}

.documents-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.document-item {
  padding: 16px;
  background-color: #f9f9f9;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.document-item:hover {
  background-color: #f0f0f0;
}

.doc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.doc-header h4 {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.doc-version {
  font-size: 12px;
  color: #999;
}

.doc-info {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #666;
}

.doc-type {
  padding: 2px 8px;
  background-color: #e3f2fd;
  border-radius: 4px;
  color: #1976d2;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .case-detail-page {
    padding: 12px;
  }

  .page-header {
    flex-wrap: wrap;
    gap: 8px;
  }

  .page-header h1 {
    font-size: 20px;
    width: 100%;
    order: 2;
  }

  .back-button, .chat-button {
    font-size: 14px;
    padding: 8px 12px;
  }

  .case-info-card, .documents-section {
    padding: 16px;
  }

  .info-section {
    margin-top: 16px;
    padding-top: 16px;
  }
}
</style>
