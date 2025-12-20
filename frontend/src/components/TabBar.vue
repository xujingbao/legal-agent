<template>
  <div class="tab-bar">
    <router-link
      v-for="tab in tabs"
      :key="tab.path"
      :to="tab.path"
      class="tab-item"
      :class="{ active: isActive(tab.path) }"
    >
      <component :is="tab.icon" class="tab-icon" />
      <span class="tab-label">{{ tab.label }}</span>
    </router-link>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { FaClipboardList, FaUser } from 'vue-icons-plus/fa';

const route = useRoute();

const tabs = [
  {
    path: '/cases',
    label: '案件',
    icon: FaClipboardList
  },
  {
    path: '/my',
    label: '我的',
    icon: FaUser
  }
];

const isActive = (path) => {
  return route.path.startsWith(path);
};
</script>

<style scoped>
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  background-color: #fff;
  border-top: 1px solid #e0e0e0;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.05);
  z-index: 100;
  height: 60px;
  padding-bottom: env(safe-area-inset-bottom);
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: #666;
  transition: all 0.2s;
  position: relative;
}

.tab-item.active {
  color: #007bff;
}

.tab-item.active::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 40px;
  height: 3px;
  background-color: #007bff;
  border-radius: 0 0 3px 3px;
}

.tab-icon {
  font-size: 22px;
  margin-bottom: 4px;
  transition: transform 0.2s;
  width: 22px;
  height: 22px;
}

.tab-item.active .tab-icon {
  transform: scale(1.1);
}

.tab-label {
  font-size: 12px;
  font-weight: 500;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .tab-bar {
    height: 56px;
  }

  .tab-icon {
    font-size: 20px;
  }

  .tab-label {
    font-size: 11px;
  }
}
</style>

