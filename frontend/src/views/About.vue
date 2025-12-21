<template>
  <div class="about-page">
    <div class="page-header">
      <button @click="$router.back()" class="back-button">
        <FaArrowLeft /> 返回
      </button>
      <h1>关于</h1>
    </div>

    <div class="about-content">
      <!-- 应用介绍卡片 -->
      <div class="intro-card">
        <div class="app-logo">
          <FaBalanceScale />
        </div>
        <h2>法律助手</h2>
        <p class="app-tagline">您的智能法律顾问</p>
      </div>

      <!-- 应用描述 -->
      <div class="description-section">
        <h3>应用简介</h3>
        <div class="description-content">
          <p>
            <strong>法律助手</strong>是一款专业的智能法律顾问应用，致力于为个人用户提供便捷、高效的法律服务支持。
          </p>
          <p>
            无论您遇到的是复杂的法律纠纷，还是日常生活中的琐碎法律事务，法律助手都能为您提供专业的指导和帮助。
          </p>
        </div>
      </div>

      <!-- 核心功能 -->
      <div class="features-section">
        <h3>核心功能</h3>
        <div class="features-list">
          <div class="feature-item">
            <div class="feature-icon">
              <FaComments />
            </div>
            <div class="feature-content">
              <h4>法律咨询</h4>
              <p>通过对话与AI法律助手交流，获得专业的法律建议和问题解答，处理日常法律琐碎事务，快速理解法律问题并制定应对策略。</p>
            </div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">
              <FaFileContract />
            </div>
            <div class="feature-content">
              <h4>案件管理</h4>
              <p>创建和管理法律案件，记录案件背景、当事人信息等关键信息，便于随时查阅和跟进。</p>
            </div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">
              <FaFileAlt />
            </div>
            <div class="feature-content">
              <h4>文书生成</h4>
              <p>自动生成各类法律文书，支持分类管理（诉讼材料、分析报告、证据材料、其他附件），适用于法院或检察院。</p>
            </div>
          </div>
          <div class="feature-item">
            <div class="feature-icon">
              <FaSearch />
            </div>
            <div class="feature-content">
              <h4>文件审查</h4>
              <p>智能审查各类法律文件，包括合同、协议、法律文书等，识别潜在风险点，提供专业修改建议，保障您的合法权益。</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 适用场景 -->
      <div class="scenarios-section">
        <h3>适用场景</h3>
        <div class="scenarios-list">
          <div class="scenario-item">
            <FaCheckCircle />
            <span>租房合同纠纷</span>
          </div>
          <div class="scenario-item">
            <FaCheckCircle />
            <span>劳动争议处理</span>
          </div>
          <div class="scenario-item">
            <FaCheckCircle />
            <span>消费维权</span>
          </div>
          <div class="scenario-item">
            <FaCheckCircle />
            <span>合同审查与起草</span>
          </div>
          <div class="scenario-item">
            <FaCheckCircle />
            <span>债务追讨</span>
          </div>
          <div class="scenario-item">
            <FaCheckCircle />
            <span>交通事故处理</span>
          </div>
          <div class="scenario-item">
            <FaCheckCircle />
            <span>邻里纠纷调解</span>
          </div>
          <div class="scenario-item">
            <FaCheckCircle />
            <span>其他日常法律事务</span>
          </div>
        </div>
      </div>

      <!-- 版本信息 -->
      <div class="version-section">
        <h3>版本信息</h3>
        <div class="version-content">
          <p>版本号：<strong>{{ appVersion }}</strong></p>
          <p>更新日期：<strong>{{ currentDate }}</strong></p>
        </div>
      </div>

      <!-- 联系与支持 -->
      <div class="support-section">
        <h3>联系与支持</h3>
        <div class="support-content">
          <p>如有任何问题或建议，欢迎通过应用内的"帮助与反馈"功能联系我们。</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { 
  FaArrowLeft, 
  FaBalanceScale, 
  FaFileContract, 
  FaComments, 
  FaFileAlt, 
  FaCheckCircle,
  FaSearch
} from 'vue-icons-plus/fa';

// 从构建时注入的版本号获取
const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';

const currentDate = computed(() => {
  const date = new Date();
  return date.toLocaleDateString('zh-CN', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
});
</script>

<style scoped>
.about-page {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 80px;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.back-button {
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
  background-color: #f0f0f0;
  color: #333;
  transition: background-color 0.2s;
}

.back-button:hover {
  background-color: #e0e0e0;
}

.back-button svg {
  width: 14px;
  height: 14px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  flex: 1;
}

.about-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.intro-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 32px;
  text-align: center;
  color: #fff;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.app-logo {
  width: 80px;
  height: 80px;
  margin: 0 auto 16px;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
}

.app-logo svg {
  width: 40px;
  height: 40px;
}

.intro-card h2 {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 8px;
}

.app-tagline {
  font-size: 16px;
  opacity: 0.9;
  margin: 0;
}

.description-section,
.features-section,
.scenarios-section,
.version-section,
.support-section {
  background-color: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.description-section h3,
.features-section h3,
.scenarios-section h3,
.version-section h3,
.support-section h3 {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid #f0f0f0;
}

.description-content {
  line-height: 1.8;
  color: #666;
}

.description-content p {
  margin-bottom: 12px;
}

.description-content p:last-child {
  margin-bottom: 0;
}

.features-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.feature-item {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.feature-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24px;
  flex-shrink: 0;
}

.feature-icon svg {
  width: 24px;
  height: 24px;
}

.feature-content h4 {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.feature-content p {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  margin: 0;
}

.scenarios-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.scenario-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background-color: #f8f9fa;
  border-radius: 8px;
  font-size: 14px;
  color: #333;
}

.scenario-item svg {
  width: 16px;
  height: 16px;
  color: #28a745;
  flex-shrink: 0;
}

.version-content,
.support-content {
  line-height: 1.8;
  color: #666;
}

.version-content p,
.support-content p {
  margin-bottom: 8px;
}

.version-content p:last-child,
.support-content p:last-child {
  margin-bottom: 0;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .about-page {
    padding: 12px;
  }

  .intro-card {
    padding: 24px;
  }

  .app-logo {
    width: 64px;
    height: 64px;
    font-size: 32px;
  }

  .app-logo svg {
    width: 32px;
    height: 32px;
  }

  .intro-card h2 {
    font-size: 24px;
  }

  .description-section,
  .features-section,
  .scenarios-section,
  .version-section,
  .support-section {
    padding: 16px;
  }

  .scenarios-list {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }
  
  .scenario-item {
    padding: 10px;
    font-size: 13px;
  }

  .features-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .feature-item {
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  
  .feature-icon {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }
  
  .feature-icon svg {
    width: 20px;
    height: 20px;
  }
  
  .feature-content {
    width: 100%;
    text-align: left;
  }
  
  .feature-content h4 {
    font-size: 14px;
    margin-bottom: 4px;
    text-align: center;
  }
  
  .feature-content p {
    font-size: 12px;
    text-align: left;
  }
}
</style>

