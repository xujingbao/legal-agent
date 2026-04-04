<template>
  <div class="case-detail-page">
    <div class="page-header">
      <button @click="$router.back()" class="back-button">
        <FaArrowLeft /> 返回
      </button>
      <h1>案件详情</h1>
    </div>
    
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="caseData" class="case-content">
      <div class="case-info-card">
        <div class="case-header-section">
          <div class="case-title-section">
            <h2>{{ caseData.title }}</h2>
            <span :class="['case-status-badge', `status-${caseData.status}`]">
              {{ caseData.status }}
            </span>
            <button
              v-if="caseData.status === '进行中'"
              @click="handleCloseCase"
              class="close-button"
            >
              <FaCheckCircle /> 结案
            </button>
          </div>
          <button @click="goToChat" class="chat-button">
            <FaComments /> 继续对话
          </button>
        </div>
        <div class="info-row">
          <span class="label">案件类型：</span>
          <span>{{ caseData.case_type || '未设置' }}</span>
        </div>
        <div class="info-row">
          <span class="label">创建时间：</span>
          <span>{{ formatDate(caseData.created_at) }}</span>
        </div>
        <div v-if="caseData.background" class="info-section">
          <h3>案件背景</h3>
          <p>{{ caseData.background }}</p>
        </div>
        <div v-if="caseData.case_details" class="info-section timeline-section">
          <h3>案件经过</h3>
          <div class="timeline">
            <div
              v-for="(item, index) in timelineItems"
              :key="index"
              class="timeline-item"
            >
              <div class="timeline-marker">
                <div class="timeline-dot"></div>
                <div v-if="index < timelineItems.length - 1" class="timeline-line"></div>
              </div>
              <div class="timeline-content">
                <div class="timeline-time" v-if="item.time">{{ item.time }}</div>
                <div class="timeline-text">{{ item.content }}</div>
              </div>
            </div>
          </div>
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

      <!-- 案件完整度 -->
      <div v-if="completeness" class="completeness-card">
        <div class="completeness-header">
          <h3>案件完整度</h3>
          <span class="completeness-score" :class="completenessLevel">{{ completeness.score }}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: completeness.score + '%' }" :class="completenessLevel"></div>
        </div>
        <div class="completeness-details">
          <div v-if="completeness.filled.length > 0" class="filled-items">
            <span v-for="item in completeness.filled" :key="item" class="tag tag-filled">{{ item }}</span>
          </div>
          <div v-if="completeness.missing.length > 0" class="missing-items">
            <span class="missing-label">待补充：</span>
            <span v-for="item in completeness.missing" :key="item" class="tag tag-missing">{{ item }}</span>
          </div>
        </div>
      </div>

      <!-- 活动记录 -->
      <div v-if="caseUpdates.length > 0" class="activity-card">
        <h3>操作记录</h3>
        <div class="activity-list">
          <div v-for="update in caseUpdates" :key="update.id" class="activity-item">
            <div class="activity-dot" :class="'type-' + getUpdateTypeClass(update.update_type)"></div>
            <div class="activity-body">
              <div class="activity-desc">{{ update.description }}</div>
              <div class="activity-time">{{ formatDate(update.created_at) }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 文档材料分类区域 -->
      <div class="documents-section">
        <h2>案件材料</h2>
        
        <!-- 分类标签页 -->
        <div class="tabs-header">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            @click="activeTab = tab.key"
            :class="['tab-button', { active: activeTab === tab.key }]"
            :title="tab.description || tab.label"
          >
            <component :is="tab.icon" class="tab-icon" />
            <span class="tab-label">{{ tab.label }}</span>
            <span v-if="getTabCount(tab.key) > 0" class="tab-count">{{ getTabCount(tab.key) }}</span>
          </button>
        </div>
        
        <!-- 标签页内容 -->
        <div class="tabs-content">
            <!-- 证据材料 -->
            <div v-show="activeTab === 'evidence'" class="tab-panel">
              <div v-if="getTabCount('evidence') === 0" class="empty">
                <component :is="emptyIcons.evidence" class="empty-icon" />
                <div class="empty-text">暂无证据材料</div>
                <div class="empty-hint">可以上传合同、票据、照片等证据文件</div>
              </div>
              <div v-else class="documents-list">
                <div
                  v-for="doc in getTabDocuments('evidence')"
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
            
            <!-- 诉讼材料 -->
            <div v-show="activeTab === 'litigation'" class="tab-panel">
              <div v-if="getTabCount('litigation') === 0" class="empty">
                <component :is="emptyIcons.litigation" class="empty-icon" />
                <div class="empty-text">暂无诉讼材料</div>
                <div class="empty-hint">可以通过对话生成起诉书、答辩状等诉讼材料</div>
              </div>
              <div v-else class="documents-list">
                <div
                  v-for="doc in getTabDocuments('litigation')"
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
            
            <!-- 分析报告 -->
            <div v-show="activeTab === 'report'" class="tab-panel">
              <div v-if="getTabCount('report') === 0" class="empty">
                <component :is="emptyIcons.report" class="empty-icon" />
                <div class="empty-text">暂无分析报告</div>
                <div class="empty-hint">可以通过对话生成案件分析报告、风险评估报告等</div>
              </div>
              <div v-else class="documents-list">
                <div
                  v-for="doc in getTabDocuments('report')"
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
            
            <!-- 其他附件 -->
            <div v-show="activeTab === 'attachment'" class="tab-panel">
              <div v-if="getTabCount('attachment') === 0" class="empty">
                <component :is="emptyIcons.attachment" class="empty-icon" />
                <div class="empty-text">暂无其他附件</div>
                <div class="empty-hint">可以上传其他相关文档和参考资料</div>
              </div>
              <div v-else class="documents-list">
                <div
                  v-for="doc in getTabDocuments('attachment')"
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
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { 
  FaArrowLeft, 
  FaComments, 
  FaGavel, 
  FaChartBar, 
  FaPaperclip, 
  FaFolder,
  FaFileAlt,
  FaInbox,
  FaCheckCircle
} from 'vue-icons-plus/fa';
import api from '../api';

const route = useRoute();
const router = useRouter();

const caseData = ref(null);
const documents = ref([]);
const loading = ref(true);
const activeTab = ref('evidence');
const completeness = ref(null);
const caseUpdates = ref([]);

// 分类标签配置
const tabs = [
  { 
    key: 'evidence', 
    label: '证据材料', 
    icon: FaPaperclip,
    description: '查看案件相关的证据材料，如合同、票据、照片等'
  },
  { 
    key: 'litigation', 
    label: '诉讼材料', 
    icon: FaGavel,
    description: '查看已生成的诉讼材料，如起诉书、答辩状等'
  },
  { 
    key: 'report', 
    label: '分析报告', 
    icon: FaChartBar,
    description: '查看案件分析报告和风险评估'
  },
  { 
    key: 'attachment', 
    label: '其他附件', 
    icon: FaFolder,
    description: '查看其他相关文档和参考资料'
  }
];

// 空状态图标配置
const emptyIcons = {
  litigation: FaFileAlt,
  report: FaChartBar,
  evidence: FaPaperclip,
  attachment: FaFolder
};

// 使用后端 LLM 解析的时间线数据
const timelineItems = computed(() => {
  // 优先使用后端解析的时间线数据
  if (caseData.value?.case_timeline && Array.isArray(caseData.value.case_timeline)) {
    return caseData.value.case_timeline;
  }
  
  // 如果没有时间线数据，但有案件经过文本，显示原始文本
  if (caseData.value?.case_details) {
    return [{
      time: null,
      content: caseData.value.case_details
    }];
  }
  
  return [];
});

onMounted(async () => {
  await loadCaseDetail();
  await Promise.all([loadDocuments(), loadCompleteness(), loadUpdates()]);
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
    documents.value = docs || [];
  } catch (error) {
    console.error('Failed to load documents:', error);
  }
};

const loadCompleteness = async () => {
  try {
    const { completeness: c } = await api.getCaseCompleteness(route.params.id);
    completeness.value = c;
  } catch (error) {
    console.error('Failed to load completeness:', error);
  }
};

const loadUpdates = async () => {
  try {
    const { updates } = await api.getCaseUpdates(route.params.id, 20);
    caseUpdates.value = updates || [];
  } catch (error) {
    console.error('Failed to load updates:', error);
  }
};

const goToChat = () => {
  router.push(`/chat/${route.params.id}`);
};

const viewDocument = (docId) => {
  // 可以打开文档详情或在新窗口显示
  window.open(`/api/documents/${docId}`, '_blank');
};

const handleCloseCase = async () => {
  if (!confirm('确定要结案吗？结案后案件状态将变为"已完成"。')) {
    return;
  }
  
  try {
    await api.closeCase(route.params.id);
    // 重新加载案件详情
    await loadCaseDetail();
    alert('案件已成功结案！');
  } catch (error) {
    console.error('Failed to close case:', error);
    alert('结案失败：' + (error.response?.data?.error || error.message));
  }
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN');
};

const DOC_TYPE_MAP = {
  evidence: ['证据', '证据材料', '合同', '票据', '照片', '截图', '录音', '录像', '鉴定'],
  litigation: ['起诉书', '答辩状', '反诉状', '上诉状', '申请书', '代理词', '辩护词', '意见书'],
  report: ['分析报告', '风险评估', '案件分析', '法律意见', '咨询意见', '评估报告'],
};

function classifyDocument(doc) {
  const docType = (doc.doc_type || '').toLowerCase();
  const title = (doc.title || '').toLowerCase();
  const text = docType + title;

  for (const [category, keywords] of Object.entries(DOC_TYPE_MAP)) {
    if (keywords.some(kw => text.includes(kw))) return category;
  }
  return 'attachment';
}

const getTabCount = (tabKey) => {
  return documents.value.filter(doc => classifyDocument(doc) === tabKey).length;
};

const getTabDocuments = (tabKey) => {
  return documents.value.filter(doc => classifyDocument(doc) === tabKey);
};

const completenessLevel = computed(() => {
  if (!completeness.value) return '';
  const s = completeness.value.score;
  if (s >= 80) return 'level-high';
  if (s >= 50) return 'level-medium';
  return 'level-low';
});

const getUpdateTypeClass = (type) => {
  const map = { '信息更新': 'update', '信息添加': 'add', '材料生成': 'doc', 'status_change': 'status' };
  return map[type] || 'default';
};
</script>

<style scoped>
.case-detail-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f5f5;
  width: 100%;
  box-sizing: border-box;
  overflow-x: hidden;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: nowrap;
}

/* 统一按钮基础样式 */
.back-button,
.chat-button,
.close-button {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
  white-space: nowrap;
}

.back-button svg,
.chat-button svg,
.close-button svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

/* 返回按钮 - 次要按钮样式 */
.back-button {
  background-color: #f0f0f0;
  color: #333;
  flex-shrink: 0;
  align-self: center;
}

.back-button:hover {
  background-color: #e0e0e0;
  transform: translateY(-1px);
}

.back-button:active {
  transform: translateY(0);
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  flex: 1;
  margin: 0;
  align-self: center;
}

.case-header-section {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 2px solid #f0f0f0;
}

.case-title-section {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.case-info-card h2 {
  margin-bottom: 0;
}

.case-status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  line-height: 1.2;
  flex-shrink: 0;
  flex-grow: 0;
  width: fit-content;
  min-width: auto;
  max-width: none;
}

/* 继续对话按钮 - 主要操作按钮 */
.chat-button {
  background-color: #007bff;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 123, 255, 0.3);
}

.chat-button:hover {
  background-color: #0056b3;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 123, 255, 0.4);
}

.chat-button:active {
  transform: translateY(0);
}

/* 结案按钮 - 成功操作按钮 */
.close-button {
  background-color: #28a745;
  color: #fff;
  box-shadow: 0 2px 8px rgba(40, 167, 69, 0.3);
}

.close-button:hover {
  background-color: #218838;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(40, 167, 69, 0.4);
}

.close-button:active {
  transform: translateY(0);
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
  font-size: 22px;
  font-weight: 600;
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

.case-status-badge.status-进行中 {
  background-color: #e3f2fd;
  color: #1976d2;
}

.case-status-badge.status-已完成 {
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

.timeline-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #e0e0e0;
}

.timeline {
  position: relative;
  margin-top: 16px;
}

.timeline-item {
  display: flex;
  margin-bottom: 16px;
  position: relative;
}

.timeline-item:last-child {
  margin-bottom: 0;
}

.timeline-item:last-child .timeline-line {
  display: none;
}

.timeline-marker {
  position: relative;
  margin-right: 16px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.timeline-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #007bff;
  border: 2px solid #fff;
  box-shadow: 0 0 0 2px #007bff;
  position: relative;
  z-index: 2;
  flex-shrink: 0;
}

.timeline-line {
  width: 2px;
  flex: 1;
  min-height: 16px;
  background: linear-gradient(to bottom, #007bff 0%, #e0e0e0 100%);
  margin-top: 4px;
  z-index: 1;
}

.timeline-content {
  flex: 1;
  padding-top: 2px;
}

.timeline-time {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
  font-weight: 500;
  line-height: 1.4;
}

.timeline-text {
  color: #333;
  line-height: 1.6;
  font-size: 14px;
  padding: 0;
  background: transparent;
  border: none;
  white-space: pre-wrap;
  word-break: break-word;
}

.timeline-item:hover .timeline-dot {
  transform: scale(1.2);
  transition: transform 0.2s;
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

/* 完整度卡片 */
.completeness-card {
  background-color: #fff;
  border-radius: 12px;
  padding: 20px 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.completeness-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.completeness-header h3 {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.completeness-score {
  font-size: 20px;
  font-weight: 700;
}

.completeness-score.level-high { color: #388e3c; }
.completeness-score.level-medium { color: #f57c00; }
.completeness-score.level-low { color: #d32f2f; }

.progress-bar {
  height: 8px;
  background-color: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 14px;
}

.progress-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.6s ease;
}

.progress-fill.level-high { background: linear-gradient(90deg, #66bb6a, #388e3c); }
.progress-fill.level-medium { background: linear-gradient(90deg, #ffb74d, #f57c00); }
.progress-fill.level-low { background: linear-gradient(90deg, #ef5350, #d32f2f); }

.completeness-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filled-items, .missing-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.missing-label {
  font-size: 12px;
  color: #999;
  flex-shrink: 0;
}

.tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.tag-filled {
  background-color: #e8f5e9;
  color: #388e3c;
}

.tag-missing {
  background-color: #fff3e0;
  color: #e65100;
}

/* 活动记录卡片 */
.activity-card {
  background-color: #fff;
  border-radius: 12px;
  padding: 20px 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.activity-card h3 {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin: 0 0 16px 0;
}

.activity-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.activity-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.activity-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-top: 6px;
  flex-shrink: 0;
}

.activity-dot.type-update { background-color: #1976d2; }
.activity-dot.type-add { background-color: #388e3c; }
.activity-dot.type-doc { background-color: #7b1fa2; }
.activity-dot.type-status { background-color: #f57c00; }
.activity-dot.type-default { background-color: #9e9e9e; }

.activity-body {
  flex: 1;
}

.activity-desc {
  font-size: 14px;
  color: #333;
  line-height: 1.5;
}

.activity-time {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.documents-section {
  background-color: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  width: 100%;
  box-sizing: border-box;
  overflow-x: hidden;
}

.documents-section h2 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 24px;
  color: #333;
}

.tabs-header {
  display: flex;
  gap: 0;
  border-bottom: 2px solid #f0f0f0;
  margin-bottom: 24px;
  overflow-x: hidden;
  overflow-y: hidden;
  width: 100%;
  justify-content: space-between;
}

.tab-button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px 8px;
  border: none;
  background: transparent;
  border-bottom: 3px solid transparent;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: #666;
  transition: all 0.3s ease;
  position: relative;
  margin-bottom: -3px;
  flex: 1;
  min-width: 0;
  border-radius: 8px 8px 0 0;
}

.tab-button:hover {
  color: #007bff;
  background-color: #f8f9fa;
}

.tab-button.active {
  color: #007bff;
  border-bottom-color: #007bff;
  font-weight: 600;
  background-color: #f0f7ff;
}

.tab-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  color: #666;
  transition: all 0.3s ease;
}

.tab-button:hover .tab-icon {
  color: #007bff;
}

.tab-button.active .tab-icon {
  color: #007bff;
}

.tab-label {
  white-space: nowrap;
  font-size: 12px;
  line-height: 1.2;
}

.tab-count {
  background-color: #e3f2fd;
  color: #1976d2;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 600;
  min-width: 18px;
  text-align: center;
  line-height: 1.4;
  margin-top: 2px;
}

.tab-button.active .tab-count {
  background-color: #007bff;
  color: #fff;
}

.tabs-content {
  min-height: 200px;
}

.tab-panel {
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.empty {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.empty-icon {
  width: 48px;
  height: 48px;
  margin-bottom: 16px;
  opacity: 0.4;
  color: #999;
}

.empty-text {
  font-size: 16px;
  font-weight: 500;
  color: #666;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 13px;
  color: #999;
  line-height: 1.5;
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
    flex-wrap: nowrap;
    gap: 12px;
    align-items: center;
  }

  .page-header h1 {
    font-size: 20px;
    flex: 1;
    min-width: 0;
  }

  /* 移动端返回按钮样式 */
  .back-button {
    flex-shrink: 0;
    padding: 8px 12px;
    font-size: 13px;
  }

  /* 移动端统一按钮样式 */
  .chat-button,
  .close-button {
    width: 100%;
    justify-content: center;
    padding: 12px 20px;
    font-size: 14px;
  }

  .case-header-section {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .case-title-section {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .case-info-card, .documents-section {
    padding: 16px;
  }

  .tabs-header {
    gap: 4px;
    margin-bottom: 16px;
  }

  .tab-button {
    padding: 10px 6px;
    font-size: 12px;
    gap: 4px;
  }

  .tab-icon {
    width: 20px;
    height: 20px;
  }

  .tab-label {
    font-size: 11px;
  }

  .tab-count {
    font-size: 9px;
    padding: 1px 5px;
  }

  .tab-count {
    font-size: 11px;
    padding: 2px 6px;
  }

  .empty {
    padding: 40px 16px;
  }

  .empty-icon {
    width: 40px;
    height: 40px;
    margin-bottom: 12px;
  }

  .empty-text {
    font-size: 15px;
  }

  .empty-hint {
    font-size: 12px;
  }

  .info-section {
    margin-top: 16px;
    padding-top: 16px;
  }

  .timeline {
    margin-top: 12px;
  }

  .timeline-item {
    margin-bottom: 14px;
  }

  .timeline-marker {
    margin-right: 12px;
  }

  .timeline-dot {
    width: 8px;
    height: 8px;
  }

  .timeline-time {
    font-size: 11px;
  }

  .timeline-text {
    font-size: 13px;
    line-height: 1.5;
  }
}
</style>
