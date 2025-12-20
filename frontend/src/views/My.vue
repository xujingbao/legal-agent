<template>
  <div class="my-page">
    <div class="page-header">
      <h1>我的</h1>
    </div>

    <div class="content-section">
      <!-- 用户信息卡片 -->
      <div class="user-card">
        <div class="avatar">
          <FaUser />
        </div>
        <div class="user-info">
          <h2>法律助手</h2>
          <p class="user-desc">您的智能法律顾问</p>
        </div>
      </div>

      <!-- 功能列表 -->
      <div class="menu-list">
        <div class="menu-group">
          <div class="menu-item" @click="goToSettings">
            <FaCog class="menu-icon" />
            <span class="menu-label">设置</span>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="goToStatistics">
            <FaChartBar class="menu-icon" />
            <span class="menu-label">使用统计</span>
            <span class="menu-arrow">›</span>
          </div>
        </div>

        <div class="menu-group">
          <div class="menu-item" @click="goToHelp">
            <FaQuestionCircle class="menu-icon" />
            <span class="menu-label">帮助与反馈</span>
            <span class="menu-arrow">›</span>
          </div>
          <div class="menu-item" @click="goToAbout">
            <FaInfoCircle class="menu-icon" />
            <span class="menu-label">关于</span>
            <span class="menu-arrow">›</span>
          </div>
        </div>
      </div>

      <!-- 统计信息 -->
      <div class="stats-section">
        <h3>使用统计</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-value">{{ stats.totalCases }}</div>
            <div class="stat-label">案件总数</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ stats.activeCases }}</div>
            <div class="stat-label">进行中</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ stats.completedCases }}</div>
            <div class="stat-label">已完成</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { FaUser, FaCog, FaChartBar, FaQuestionCircle, FaInfoCircle } from 'vue-icons-plus/fa';
import api from '../api';

const router = useRouter();
const stats = ref({
  totalCases: 0,
  activeCases: 0,
  completedCases: 0
});

onMounted(async () => {
  await loadStats();
});

const loadStats = async () => {
  try {
    const { cases } = await api.getCases();
    stats.value.totalCases = cases.length;
    stats.value.activeCases = cases.filter(c => c.status === '进行中').length;
    stats.value.completedCases = cases.filter(c => c.status === '已完成').length;
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
};

const goToSettings = () => {
  router.push('/settings');
};

const goToStatistics = () => {
  // TODO: 实现统计页面
  alert('统计功能开发中...');
};

const goToHelp = () => {
  // TODO: 实现帮助页面
  alert('帮助功能开发中...');
};

const goToAbout = () => {
  router.push('/about');
};
</script>

<style scoped>
.my-page {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 80px;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
}

.content-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.user-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  color: #fff;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  color: #fff;
}

.avatar svg {
  width: 32px;
  height: 32px;
}

.user-info h2 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 4px;
}

.user-desc {
  font-size: 14px;
  opacity: 0.9;
}

.menu-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.menu-group {
  background-color: #fff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 16px 20px;
  cursor: pointer;
  transition: background-color 0.2s;
  border-bottom: 1px solid #f0f0f0;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-item:hover {
  background-color: #f8f9fa;
}

.menu-icon {
  font-size: 20px;
  margin-right: 12px;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  color: #666;
}

.menu-label {
  flex: 1;
  font-size: 16px;
  color: #333;
}

.menu-arrow {
  font-size: 20px;
  color: #999;
}

.stats-section {
  background-color: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.stats-section h3 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.stat-item {
  text-align: center;
  padding: 16px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #007bff;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #666;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .my-page {
    padding: 12px;
  }

  .user-card {
    padding: 20px;
  }

  .avatar {
    width: 56px;
    height: 56px;
    font-size: 28px;
  }

  .stats-grid {
    gap: 12px;
  }

  .stat-item {
    padding: 12px;
  }

  .stat-value {
    font-size: 20px;
  }
}
</style>

