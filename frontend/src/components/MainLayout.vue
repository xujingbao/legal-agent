<template>
  <div class="main-layout">
    <div class="main-content">
      <router-view />
    </div>
    <TabBar />
  </div>
</template>

<script setup>
import TabBar from './TabBar.vue';
</script>

<style scoped>
.main-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh; /* 使用动态视口高度，适配移动浏览器 */
  overflow: hidden;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 60px; /* TabBar 高度 */
}

/* 移动端适配 */
@media (max-width: 768px) {
  .main-content {
    padding-bottom: 56px;
  }
}
</style>

