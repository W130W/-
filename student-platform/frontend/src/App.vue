<template>
  <router-view />
</template>

<script setup lang="ts">
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f5f7fa;
  color: #1f2937;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

:root {
  --el-color-primary: #1d4ed8;
  --el-color-primary-light-3: #3b82f6;
  --el-color-primary-light-5: #60a5fa;
  --el-color-primary-light-7: #93c5fd;
  --el-color-primary-light-9: #dbeafe;
  --el-color-primary-dark-2: #1e40af;
  --el-border-radius-base: 6px;
  --brand-primary: #1d4ed8;
  --brand-primary-light: #3b82f6;
  --brand-primary-dark: #1e40af;
  --sidebar-bg: #0f172a;
  --sidebar-active: #1e3a5f;
  --text-primary: #111827;
  --text-secondary: #6b7280;
  --text-muted: #9ca3af;
  --bg-page: #f5f7fa;
  --bg-card: #ffffff;
  --bg-section: #f9fafb;
  --border-color: #e5e7eb;
  --border-light: #f3f4f6;
  --shadow-sm: 0 1px 2px rgba(0,0,0,0.04);
  --shadow-md: 0 2px 8px rgba(0,0,0,0.06);
  --shadow-lg: 0 8px 24px rgba(0,0,0,0.08);
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --success: #059669;
  --warning: #d97706;
  --danger: #dc2626;
  --info: #2563eb;
  --accent-blue: #1d4ed8;
  --accent-green: #059669;
  --accent-amber: #d97706;
  --accent-red: #dc2626;
  --accent-purple: #7c3aed;
  --accent-cyan: #0891b2;
}

:deep(.el-button--primary) {
  background-color: var(--brand-primary) !important;
  border-color: var(--brand-primary) !important;
  font-weight: 500;
  letter-spacing: 0.3px;
}

:deep(.el-button--primary:hover) {
  background-color: var(--brand-primary-light) !important;
  border-color: var(--brand-primary-light) !important;
}

:deep(.el-button--default) {
  font-weight: 500;
}

:deep(.el-dialog) {
  border-radius: var(--radius-lg) !important;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,0.12) !important;
}

:deep(.el-dialog__header) {
  background: #fafbfc;
  border-bottom: 1px solid var(--border-color);
  padding: 16px 24px !important;
}

:deep(.el-dialog__title) {
  font-weight: 600 !important;
  color: var(--text-primary) !important;
  font-size: 15px !important;
}

:deep(.el-dialog__body) {
  padding: 24px !important;
}

:deep(.el-dialog__footer) {
  border-top: 1px solid var(--border-light);
  padding: 12px 24px !important;
}

:deep(.el-input__wrapper) {
  border-radius: var(--radius-sm) !important;
  box-shadow: 0 0 0 1px var(--border-color) inset !important;
  transition: box-shadow 0.1s ease !important;
}

:deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #d1d5db inset !important;
}

:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--brand-primary) inset, 0 0 0 2px rgba(29,78,216,0.1) inset !important;
}

/* 加速所有 Element Plus 过渡动画 */
:deep(.el-dialog) {
  transition: opacity 0.15s ease, transform 0.15s ease !important;
}

:deep(.el-drawer) {
  transition: transform 0.15s ease !important;
}

:deep(.el-dropdown-menu) {
  transition: opacity 0.1s ease !important;
}

:deep(.el-popper) {
  transition: opacity 0.1s ease !important;
}

:deep(.el-select-dropdown) {
  transition: opacity 0.1s ease !important;
}

:deep(.el-message) {
  transition: opacity 0.15s ease, transform 0.15s ease !important;
}

:deep(.el-loading-mask) {
  transition: opacity 0.1s ease !important;
}

:deep(.el-select .el-input__wrapper) {
  border-radius: var(--radius-sm) !important;
}

:deep(.el-badge__content) {
  border: none;
  font-weight: 600;
}

:deep(.el-table) {
  --el-table-border-color: var(--border-color);
  --el-table-header-bg-color: #f9fafb;
}

:deep(.el-table th.el-table__cell) {
  background-color: #f9fafb !important;
  color: var(--text-secondary) !important;
  font-weight: 600 !important;
  font-size: 12px !important;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 12px 0 !important;
}

:deep(.el-table td.el-table__cell) {
  font-size: 13px;
  padding: 10px 0 !important;
}

:deep(.el-table .el-table__row:hover > td) {
  background-color: #f8fafc !important;
}

:deep(.el-card) {
  border-radius: var(--radius-lg) !important;
  border: 1px solid var(--border-color) !important;
  box-shadow: var(--shadow-sm) !important;
}

:deep(.el-tag) {
  border-radius: 4px !important;
  font-weight: 500 !important;
}

:deep(.el-pagination) {
  margin-top: 16px;
  justify-content: center;
}

:deep(.el-pagination .el-pager li.is-active) {
  background-color: var(--brand-primary) !important;
}

:deep(.el-form-item__label) {
  font-weight: 500 !important;
  color: var(--text-secondary) !important;
  font-size: 13px !important;
}

:deep(.el-tabs__item) {
  font-weight: 500 !important;
}

:deep(.el-tabs__active-bar) {
  background-color: var(--brand-primary) !important;
}

:deep(.el-drawer__header) {
  border-bottom: 1px solid var(--border-light);
  margin-bottom: 0 !important;
  padding: 16px 20px !important;
}

::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}
::-webkit-scrollbar-track {
  background: transparent;
}

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.page-header h2 {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 2px;
  letter-spacing: -0.2px;
}

.header-sub {
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 400;
}

@media (max-width: 768px) {
  .el-aside {
    position: fixed !important;
    z-index: 1000;
    height: 100vh;
    transform: translateX(0);
    transition: transform 0.3s;
  }

  .el-aside.mobile-hidden {
    transform: translateX(-100%);
  }

  .el-main {
    padding: 12px !important;
  }

  .el-dialog {
    width: 92vw !important;
    margin: 0 auto;
  }

  .el-table {
    font-size: 12px;
  }
}
</style>
