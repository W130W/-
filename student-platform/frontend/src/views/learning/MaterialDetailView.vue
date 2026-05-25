<template>
  <div class="page-container">
    <el-button :icon="ArrowLeft" text @click="router.back()" style="margin-bottom: 16px;">返回</el-button>

    <div v-if="material" class="material-layout">
      <!-- 左侧主内容 -->
      <div class="main-content">
        <div class="detail-header">
          <div class="type-badge" :style="{ background: typeColor(material.type) }">
            {{ typeLabel(material.type) }}
          </div>
          <h1>{{ material.title }}</h1>
          <div class="meta">
            <span>
              发布者：{{ material.teacher_name }}
              <el-tag v-if="material.creator_role === 'department_head'" type="warning" size="small" class="role-tag">系主任</el-tag>
              <el-tag v-else-if="material.creator_role === 'admin'" type="danger" size="small" class="role-tag">管理员</el-tag>
              <el-tag v-else-if="material.creator_role === 'principal'" type="success" size="small" class="role-tag">校长</el-tag>
            </span>
            <span>专区：{{ material.zone_name }}</span>
            <span v-if="material.required_duration > 0">
              规定时长：{{ formatDuration(material.required_duration) }}
            </span>
          </div>
        </div>

        <!-- 进度条（学生） -->
        <div v-if="authStore.isStudent && material.required_duration > 0" class="progress-section">
          <div class="progress-label">
            <span>学习进度</span>
            <span>{{ formatDuration(currentDuration) }} / {{ formatDuration(material.required_duration) }}</span>
          </div>
          <el-progress
            :percentage="progressPercent"
            :status="material.progress?.is_completed ? 'success' : undefined"
            :stroke-width="10"
          />
          <el-tag v-if="material.progress?.is_completed" type="success" style="margin-top: 8px;">✓ 已完成</el-tag>
        </div>

        <!-- 内容区域 -->
        <div class="content-area">
          <!-- 视频 -->
          <template v-if="material.type === 'video'">
            <div class="video-wrapper">
              <!-- 本地上传视频 -->
              <template v-if="isLocalVideo(material.content)">
                <video
                  :src="material.content"
                  controls
                  class="local-video-player"
                  preload="metadata"
                ></video>
              </template>
              <!-- B站视频 -->
              <template v-else-if="getBilibiliId(material.content)">
                <iframe
                  :src="`https://player.bilibili.com/player.html?bvid=${getBilibiliId(material.content)}&page=1&high_quality=1&danmaku=0`"
                  class="bilibili-player"
                  scrolling="no" border="0" frameborder="no" framespacing="0" allowfullscreen="true"
                ></iframe>
                <div class="video-btn-row" style="margin-top:12px">
                  <a :href="ensureHttps(material.content)" target="_blank" class="video-open-btn">🔗 在B站打开</a>
                  <button class="video-copy-btn" @click="copyUrl(material.content)">📋 复制链接</button>
                </div>
              </template>
              <!-- 其他链接视频 -->
              <template v-else>
                <div class="video-cover-box">
                  <div class="video-play-icon">▶</div>
                  <div class="video-title-overlay">{{ material.title }}</div>
                </div>
                <div class="video-links">
                  <div class="video-url-row">
                    <span class="video-url-label">视频链接：</span>
                    <span class="video-url-text">{{ material.content }}</span>
                  </div>
                  <div class="video-btn-row">
                    <a :href="ensureHttps(material.content)" target="_blank" class="video-open-btn">🎬 打开视频</a>
                    <button class="video-copy-btn" @click="copyUrl(material.content)">📋 复制链接</button>
                  </div>
                  <div class="video-hint">如果无法打开，请复制链接后粘贴到浏览器地址栏</div>
                </div>
              </template>
            </div>
          </template>

          <!-- PDF -->
          <template v-else-if="material.type === 'pdf'">
            <div class="pdf-viewer">
              <el-link :href="material.content" target="_blank" type="primary" :icon="Document">
                点击查看/下载 PDF 文件
              </el-link>
            </div>
          </template>

          <!-- 文章 -->
          <template v-else-if="material.type === 'article'">
            <div class="article-content" v-html="material.content"></div>
          </template>

          <!-- 链接 -->
          <template v-else-if="material.type === 'link'">
            <div class="link-content">
              <el-link :href="material.content" target="_blank" type="primary" :icon="Link">
                {{ material.content }}
              </el-link>
            </div>
          </template>

          <!-- 图片 -->
          <template v-else-if="material.type === 'image'">
            <div class="image-content">
              <img :src="material.content" :alt="material.title" class="material-image" />
            </div>
          </template>
        </div>

        <div v-if="material.description" class="description">
          <h3>资料说明</h3>
          <p>{{ material.description }}</p>
        </div>
      </div>

      <!-- 右侧 AI 助手面板（仅学生可见） -->
      <div v-if="authStore.isStudent" class="ai-panel">
        <!-- 角色区域 -->
        <div class="ai-character-area">
          <div class="ai-glow"></div>

          <!-- SVG 机器人 -->
          <div class="ai-robot" :class="{ talking: aiLoading, idle: !aiLoading }">
            <svg width="110" height="130" viewBox="0 0 110 130" fill="none">
              <!-- 天线 -->
              <line x1="55" y1="6" x2="55" y2="18" stroke="#a5b4fc" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="55" cy="5" r="4" fill="#6366f1">
                <animate attributeName="r" values="4;6;4" dur="2s" repeatCount="indefinite"/>
                <animate attributeName="fill" values="#6366f1;#a5b4fc;#6366f1" dur="2s" repeatCount="indefinite"/>
              </circle>

              <!-- 头部 -->
              <rect x="18" y="18" width="74" height="56" rx="16" fill="url(#headGrad)"/>
              <defs>
                <linearGradient id="headGrad" x1="18" y1="18" x2="92" y2="74">
                  <stop offset="0%" stop-color="#4f46e5"/>
                  <stop offset="100%" stop-color="#7c3aed"/>
                </linearGradient>
                <linearGradient id="bodyGrad" x1="26" y1="80" x2="84" y2="125">
                  <stop offset="0%" stop-color="#3730a3"/>
                  <stop offset="100%" stop-color="#5b21b6"/>
                </linearGradient>
              </defs>

              <!-- 眼睛 -->
              <rect x="30" y="32" width="16" height="12" rx="6" fill="#e0e7ff"/>
              <rect x="64" y="32" width="16" height="12" rx="6" fill="#e0e7ff"/>
              <circle cx="38" cy="38" r="4" fill="#1e1b4b">
                <animate attributeName="cx" values="38;40;38;36;38" dur="4s" repeatCount="indefinite"/>
              </circle>
              <circle cx="72" cy="38" r="4" fill="#1e1b4b">
                <animate attributeName="cx" values="72;74;72;70;72" dur="4s" repeatCount="indefinite"/>
              </circle>
              <circle cx="40" cy="36" r="1.5" fill="white" opacity="0.9"/>
              <circle cx="74" cy="36" r="1.5" fill="white" opacity="0.9"/>

              <!-- 嘴巴 -->
              <rect x="38" y="56" width="34" height="7" rx="3.5" fill="#312e81">
                <animate v-if="aiLoading" attributeName="height" values="7;10;7" dur="0.4s" repeatCount="indefinite"/>
              </rect>

              <!-- 耳朵 -->
              <rect x="12" y="32" width="8" height="18" rx="4" fill="#4338ca"/>
              <rect x="90" y="32" width="8" height="18" rx="4" fill="#4338ca"/>

              <!-- 身体 -->
              <rect x="26" y="80" width="58" height="44" rx="12" fill="url(#bodyGrad)"/>

              <!-- 胸口屏幕 -->
              <rect x="35" y="88" width="40" height="26" rx="7" fill="#1e1b4b"/>
              <rect x="38" y="91" width="34" height="20" rx="5" fill="#0f0f2e"/>
              <polyline points="40,101 45,96 50,106 55,99 60,103 65,97 70,101" stroke="#6366f1" stroke-width="1.8" fill="none" stroke-linecap="round">
                <animate attributeName="points"
                  values="40,101 45,96 50,106 55,99 60,103 65,97 70,101;
                          40,101 45,106 50,96 55,103 60,99 65,105 70,101;
                          40,101 45,96 50,106 55,99 60,103 65,97 70,101"
                  dur="1.5s" repeatCount="indefinite"/>
              </polyline>

              <!-- 手臂 -->
              <rect x="8" y="84" width="20" height="9" rx="4.5" fill="#4338ca">
                <animateTransform attributeName="transform" type="rotate"
                  values="0 18 88.5;-12 18 88.5;0 18 88.5;8 18 88.5;0 18 88.5"
                  dur="3s" repeatCount="indefinite"/>
              </rect>
              <rect x="82" y="84" width="20" height="9" rx="4.5" fill="#4338ca">
                <animateTransform attributeName="transform" type="rotate"
                  values="0 92 88.5;12 92 88.5;0 92 88.5;-8 92 88.5;0 92 88.5"
                  dur="3s" repeatCount="indefinite"/>
              </rect>

              <!-- 脚 -->
              <rect x="34" y="122" width="16" height="7" rx="3.5" fill="#3730a3"/>
              <rect x="60" y="122" width="16" height="7" rx="3.5" fill="#3730a3"/>
            </svg>

            <!-- 浮动粒子 -->
            <div class="particle p1">✦</div>
            <div class="particle p2">★</div>
            <div class="particle p3">◆</div>
          </div>

          <div class="ai-name">小智</div>
          <div class="ai-status">
            <span class="status-dot" :class="{ active: !aiLoading, thinking: aiLoading }"></span>
            {{ aiLoading ? '思考中...' : '随时为你解答' }}
          </div>
        </div>

        <!-- 对话区域 -->
        <div class="ai-chat-area">
          <div class="ai-messages" ref="aiMsgRef">
            <div v-if="!aiMessages.length" class="ai-welcome">
              <div class="ai-bubble assistant-bubble">
                你好！我是 AI 学习助手小智 👋<br>
                有关于「{{ material.title }}」的问题都可以问我～
              </div>
              <div class="ai-suggestions">
                <button v-for="s in suggestions" :key="s" class="ai-suggest-btn" @click="askQuestion(s)">
                  {{ s }}
                </button>
              </div>
            </div>
            <template v-else>
              <div v-for="(msg, i) in aiMessages" :key="i" class="ai-msg-row" :class="msg.role">
                <div v-if="msg.role === 'assistant'" class="msg-avatar">🤖</div>
                <div class="ai-bubble" :class="msg.role === 'user' ? 'user-bubble' : 'assistant-bubble'">
                  {{ msg.content }}
                </div>
                <div v-if="msg.role === 'user'" class="msg-avatar user-av">我</div>
              </div>
            </template>
            <div v-if="aiLoading" class="ai-msg-row assistant">
              <div class="msg-avatar">🤖</div>
              <div class="ai-bubble assistant-bubble ai-typing">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>

          <div class="ai-input-area">
            <el-input
              v-model="aiInput"
              placeholder="问我任何问题..."
              @keyup.enter="sendAI"
              :disabled="aiLoading"
              size="small"
            />
            <button class="ai-send-btn" :disabled="!aiInput.trim() || aiLoading" @click="sendAI">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <el-skeleton v-else :rows="8" animated />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Document, Link } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useStatsStore } from '@/stores/stats'
import { learningApi, aiApi } from '@/api'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const statsStore = useStatsStore()

const materialId = Number(route.params.id)
const material = ref<any>(null)
const currentDuration = ref(0)
let heartbeatTimer: ReturnType<typeof setInterval> | null = null
let startTime = 0

// AI 助手
const aiMessages = ref<{ role: string; content: string }[]>([])
const aiInput = ref('')
const aiLoading = ref(false)
const aiMsgRef = ref<HTMLElement>()

const suggestions = computed(() => {
  const t = material.value?.type
  if (t === 'article') return ['这篇文章的核心要点是什么？', '能举个实际例子吗？', '这个知识点有什么难点？']
  return ['这个资料的主要内容是什么？', '学习这个需要什么基础？', '有什么实际应用场景？']
})

async function askQuestion(q: string) {
  try {
    aiInput.value = q
    await sendAI()
  } catch (e) {
    console.error('提问失败:', e)
    aiMessages.value.push({ role: 'assistant', content: '抱歉，发送问题失败，请稍后重试' })
  }
}

async function sendAI() {
  if (!aiInput.value.trim() || aiLoading.value) return
  const question = aiInput.value.trim()
  aiMessages.value.push({ role: 'user', content: question })
  aiInput.value = ''
  aiLoading.value = true
  await nextTick()
  if (aiMsgRef.value) aiMsgRef.value.scrollTop = aiMsgRef.value.scrollHeight
  try {
    // 传递历史对话，实现多轮上下文
    const history = aiMessages.value.slice(0, -1) // 不含刚加入的这条
    const res: any = await aiApi.ask({ question, material_id: materialId, history })
    aiMessages.value.push({ role: 'assistant', content: res.data?.answer || '抱歉，暂时无法回答' })
  } catch {
    aiMessages.value.push({ role: 'assistant', content: '抱歉，AI 服务暂时不可用，请稍后重试' })
  } finally {
    aiLoading.value = false
    await nextTick()
    if (aiMsgRef.value) aiMsgRef.value.scrollTop = aiMsgRef.value.scrollHeight
  }
}

const progressPercent = computed(() => {
  if (!material.value?.required_duration) return 0
  return Math.min(100, Math.round((currentDuration.value / material.value.required_duration) * 100))
})

function isLocalVideo(url: string): boolean {
  if (!url) return false
  return url.startsWith('/uploads/') || url.startsWith('uploads/')
}

function getBilibiliId(url: string): string | null {
  if (!url) return null
  const bvMatch = url.match(/BV[a-zA-Z0-9]+/)
  return bvMatch ? bvMatch[0] : null
}

function ensureHttps(url: string) {
  if (!url) return '#'
  let u = url.trim()
  // 处理可能的URL格式错误：移除空格和重复的http
  u = u.replace(/\s+/g, '')
  // 处理重复的http:// 或 https://
  u = u.replace(/https?:\/\/(?:https?:\/\/)+/g, 'https://')
  // 处理 http// 缺少冒号的情况
  u = u.replace(/http\/\//g, 'http://')
  u = u.replace(/https\/\//g, 'https://')
  if (u.startsWith('http://') || u.startsWith('https://')) return u
  return 'https://' + u
}

function copyUrl(url: string) {
  const u = ensureHttps(url)
  navigator.clipboard.writeText(u)
    .then(() => ElMessage.success('链接已复制'))
    .catch(() => ElMessage.info(`请手动复制：${u}`))
}

function typeLabel(type: string) {
  const map: Record<string, string> = { video: '视频', pdf: 'PDF', article: '文章', link: '链接', image: '图片', file: '文件' }
  return map[type] || type
}

function typeColor(type: string) {
  const map: Record<string, string> = { video: '#f56c6c', pdf: '#e6a23c', article: '#409eff', link: '#67c23a', image: '#a855f7', file: '#06b6d4' }
  return map[type] || '#909399'
}

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}秒`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`
  return `${Math.floor(seconds / 3600)}小时${Math.floor((seconds % 3600) / 60)}分钟`
}

function startHeartbeat() {
  if (!authStore.isStudent) return
  startTime = Date.now()
  heartbeatTimer = setInterval(async () => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000)
    const newDuration = currentDuration.value + elapsed
    try {
      const res: any = await learningApi.syncProgress({ material_id: materialId, duration_seconds: newDuration })
      startTime = Date.now()
      currentDuration.value = res.data?.duration_seconds ?? newDuration
      if (res.data?.is_completed) {
        if (!material.value.progress) material.value.progress = {}
        material.value.progress.is_completed = true
      }
    } catch {}
  }, 30000)
}

onMounted(async () => {
  try {
    const res: any = await learningApi.getMaterialDetail(materialId)
    material.value = res.data
    currentDuration.value = res.data?.progress?.duration_seconds || 0
    startHeartbeat()
  } catch {}
})

onUnmounted(async () => {
  if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null }
  if (authStore.isStudent && material.value && startTime > 0) {
    const elapsed = Math.floor((Date.now() - startTime) / 1000)
    try { await learningApi.syncProgress({ material_id: materialId, duration_seconds: currentDuration.value + elapsed }) } catch {}
  }
  if (authStore.isStudent) statsStore.refreshLearning(true)
})
</script>

<style scoped>
.page-container { width: 100%; }

.material-layout {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 24px;
  align-items: start;
}

.main-content { display: flex; flex-direction: column; gap: 20px; }

.detail-header { }
.type-badge { display: inline-block; color: #fff; font-size: 12px; padding: 3px 10px; border-radius: 4px; margin-bottom: 12px; }
.detail-header h1 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 12px; line-height: 1.4; }
.meta { display: flex; gap: 20px; font-size: 13px; color: var(--text-muted); flex-wrap: wrap; }
.meta span { display: flex; align-items: center; gap: 6px; }
.role-tag { font-size: 10px; padding: 0 4px; height: 18px; line-height: 16px; }

.progress-section { background: var(--bg-section); border-radius: var(--radius-sm); padding: 16px 20px; }
.progress-label { display: flex; justify-content: space-between; font-size: 13px; color: var(--text-secondary); margin-bottom: 8px; }

.content-area { background: var(--bg-card); border-radius: var(--radius-md); padding: 24px; border: 1px solid var(--border-color); }

.video-wrapper { }
.bilibili-player { width: 100%; height: 400px; border-radius: var(--radius-md); border: none; display: block; }
.local-video-player { width: 100%; max-height: 500px; border-radius: var(--radius-md); background: #000; display: block; }
.video-cover-box { background: linear-gradient(135deg,#1a1a2e,#16213e); border-radius: var(--radius-md); height: 140px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; margin-bottom: 16px; }
.video-play-icon { width: 56px; height: 56px; background: rgba(249,115,22,.9); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; color: #fff; box-shadow: 0 8px 24px rgba(249,115,22,.4); }
.video-title-overlay { font-size: 13px; color: rgba(255,255,255,.7); max-width: 80%; text-align: center; }
.video-links { display: flex; flex-direction: column; gap: 10px; }
.video-url-row { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: var(--bg-section); border-radius: var(--radius-sm); font-size: 12px; word-break: break-all; }
.video-url-label { color: var(--text-muted); white-space: nowrap; font-weight: 600; }
.video-url-text { color: var(--text-primary); }
.video-btn-row { display: flex; gap: 10px; justify-content: center; }
.video-open-btn { display: inline-flex; align-items: center; gap: 6px; background: #f97316; color: #fff; padding: 10px 22px; border-radius: var(--radius-sm); font-size: 14px; font-weight: 600; text-decoration: none; box-shadow: 0 4px 14px rgba(249,115,22,.4); transition: opacity 0.15s; }
.video-open-btn:hover { opacity: 0.9; }
.video-copy-btn { display: inline-flex; align-items: center; gap: 6px; background: var(--bg-section); color: var(--text-secondary); padding: 10px 18px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 600; border: 1px solid var(--border-color); cursor: pointer; transition: opacity 0.15s; }
.video-copy-btn:hover { opacity: 0.9; }
.video-hint { font-size: 12px; color: var(--text-muted); text-align: center; }

.pdf-viewer { text-align: center; padding: 40px; }
.article-content { font-size: 15px; line-height: 1.9; color: var(--text-primary); }
.article-content :deep(h2) { font-size: 20px; font-weight: 700; color: var(--text-primary); margin: 28px 0 14px; padding-bottom: 8px; border-bottom: 2px solid var(--brand-primary); }
.article-content :deep(h3) { font-size: 16px; font-weight: 600; color: var(--text-primary); margin: 20px 0 10px; padding-left: 10px; border-left: 3px solid var(--brand-primary); }
.article-content :deep(p) { margin: 10px 0; color: #444; }
.article-content :deep(ul), .article-content :deep(ol) { padding-left: 24px; margin: 10px 0; }
.article-content :deep(li) { margin: 6px 0; color: #444; }
.article-content :deep(code) { background: #f5f5f5; border-radius: 4px; padding: 2px 6px; font-family: 'Courier New', monospace; font-size: 13px; color: #e83e8c; }
.article-content :deep(pre) { background: #1e1e2e; border-radius: var(--radius-md); padding: 20px; overflow-x: auto; margin: 16px 0; }
.article-content :deep(pre code) { background: none; color: #cdd6f4; font-size: 13px; padding: 0; line-height: 1.7; }
.article-content :deep(strong) { color: var(--text-primary); font-weight: 600; }

.link-content { text-align: center; padding: 40px; font-size: 15px; }
.image-content { text-align: center; padding: 16px 0; }
.material-image { max-width: 100%; max-height: 600px; border-radius: var(--radius-md); box-shadow: var(--shadow-lg); }

.description { background: var(--bg-card); border-radius: var(--radius-md); padding: 20px 24px; border: 1px solid var(--border-color); }
.description h3 { font-size: 15px; font-weight: 600; color: var(--text-primary); margin-bottom: 10px; }
.description p { font-size: 14px; color: var(--text-secondary); line-height: 1.6; }

/* ===== 右侧 AI 面板 ===== */
.ai-panel {
  position: sticky;
  top: 20px;
  background: linear-gradient(180deg, #0f0f1a 0%, #1a1040 100%);
  border-radius: 24px;
  overflow: hidden;
  border: 1px solid rgba(99,102,241,.3);
  box-shadow: 0 8px 40px rgba(99,102,241,.2), 0 0 0 1px rgba(255,255,255,.05);
}

/* 角色区域 */
.ai-character-area {
  padding: 20px 16px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  overflow: hidden;
}

.ai-glow {
  position: absolute;
  width: 180px; height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(99,102,241,.4) 0%, transparent 70%);
  top: -60px; left: 50%; transform: translateX(-50%);
  pointer-events: none;
}

.ai-robot {
  position: relative;
  z-index: 1;
  filter: drop-shadow(0 8px 24px rgba(99,102,241,.5));
}
.ai-robot.idle { animation: float 3s ease-in-out infinite; }
.ai-robot.talking { animation: talking 0.3s ease-in-out infinite alternate; }

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}
@keyframes talking {
  0% { transform: translateY(0) scale(1); }
  100% { transform: translateY(-3px) scale(1.02); }
}

/* 浮动粒子 */
.particle { position: absolute; font-size: 11px; color: #a5b4fc; opacity: 0.7; pointer-events: none; }
.p1 { top: 8px; left: 8px; animation: orbit1 4s linear infinite; }
.p2 { top: 16px; right: 6px; animation: orbit2 5s linear infinite; }
.p3 { bottom: 8px; left: 18px; animation: orbit3 6s linear infinite; }

@keyframes orbit1 { 0% { transform: translate(0,0) rotate(0deg); opacity:.7; } 50% { transform: translate(10px,-14px) rotate(180deg); opacity:.3; } 100% { transform: translate(0,0) rotate(360deg); opacity:.7; } }
@keyframes orbit2 { 0% { transform: translate(0,0) scale(1); opacity:.5; } 50% { transform: translate(-10px,9px) scale(1.5); opacity:.9; } 100% { transform: translate(0,0) scale(1); opacity:.5; } }
@keyframes orbit3 { 0% { transform: translate(0,0) rotate(0deg); opacity:.6; } 33% { transform: translate(13px,-7px) rotate(120deg); opacity:.2; } 66% { transform: translate(-4px,10px) rotate(240deg); opacity:.8; } 100% { transform: translate(0,0) rotate(360deg); opacity:.6; } }

.ai-name { font-size: 16px; font-weight: 800; color: #fff; margin-top: 6px; letter-spacing: 2px; text-shadow: 0 0 20px rgba(165,180,252,.8); }
.ai-status { display: flex; align-items: center; gap: 5px; font-size: 11px; color: rgba(255,255,255,.6); margin-top: 3px; }
.status-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.status-dot.active { background: #10b981; box-shadow: 0 0 6px #10b981; animation: pulse-dot 2s infinite; }
.status-dot.thinking { background: #f59e0b; box-shadow: 0 0 6px #f59e0b; animation: pulse-dot 0.6s infinite; }
@keyframes pulse-dot { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:.5; transform:scale(1.3); } }

/* 对话区域 */
.ai-chat-area { background: rgba(255,255,255,.04); border-top: 1px solid rgba(255,255,255,.08); }

.ai-messages {
  height: 280px;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  scrollbar-width: thin;
  scrollbar-color: rgba(99,102,241,.3) transparent;
}
.ai-messages::-webkit-scrollbar { width: 3px; }
.ai-messages::-webkit-scrollbar-thumb { background: rgba(99,102,241,.3); border-radius: 2px; }

.ai-welcome { display: flex; flex-direction: column; gap: 10px; }

.ai-msg-row { display: flex; align-items: flex-end; gap: 6px; }
.ai-msg-row.user { flex-direction: row-reverse; }

.msg-avatar { width: 26px; height: 26px; border-radius: 7px; display: flex; align-items: center; justify-content: center; font-size: 13px; flex-shrink: 0; background: rgba(99,102,241,.2); }
.user-av { background: linear-gradient(135deg,#6366f1,#8b5cf6); color: #fff; font-size: 10px; font-weight: 700; }

.ai-bubble { max-width: 82%; padding: 8px 12px; border-radius: 12px; font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; }
.assistant-bubble { background: rgba(255,255,255,.1); color: #e5e7eb; border-radius: 4px 12px 12px 12px; border: 1px solid rgba(255,255,255,.08); }
.user-bubble { background: linear-gradient(135deg,#6366f1,#8b5cf6); color: #fff; border-radius: 12px 4px 12px 12px; }

.ai-suggestions { display: flex; flex-direction: column; gap: 5px; margin-top: 4px; }
.ai-suggest-btn { padding: 6px 10px; background: rgba(99,102,241,.15); border: 1px solid rgba(99,102,241,.3); border-radius: 8px; font-size: 11px; color: #a5b4fc; cursor: pointer; transition: all 0.2s; text-align: left; }
.ai-suggest-btn:hover { background: rgba(99,102,241,.35); color: #fff; border-color: #6366f1; }

.ai-typing { display: flex; align-items: center; gap: 4px; padding: 10px 14px !important; }
.ai-typing span { width: 5px; height: 5px; background: #a5b4fc; border-radius: 50%; animation: bounce 1.2s infinite; }
.ai-typing span:nth-child(2) { animation-delay: 0.2s; }
.ai-typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-5px); } }

.ai-input-area { display: flex; gap: 7px; padding: 9px 10px; border-top: 1px solid rgba(255,255,255,.06); background: rgba(0,0,0,.2); }
:deep(.ai-input-area .el-input__wrapper) { background: rgba(255,255,255,.08) !important; border: 1px solid rgba(255,255,255,.12) !important; box-shadow: none !important; border-radius: 9px !important; }
:deep(.ai-input-area .el-input__inner) { color: #e5e7eb !important; font-size: 12px; }
:deep(.ai-input-area .el-input__inner::placeholder) { color: rgba(255,255,255,.3) !important; }

.ai-send-btn { width: 34px; height: 34px; border-radius: 9px; background: linear-gradient(135deg,#6366f1,#8b5cf6); border: none; color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.2s; box-shadow: 0 4px 12px rgba(99,102,241,.4); }
.ai-send-btn:disabled { background: rgba(255,255,255,.1); box-shadow: none; cursor: not-allowed; }
.ai-send-btn:not(:disabled):hover { transform: scale(1.1); box-shadow: 0 6px 16px rgba(99,102,241,.6); }

/* 响应式 */
@media (max-width: 1100px) {
  .material-layout { grid-template-columns: 1fr; }
  .ai-panel { position: static; }
}
</style>
