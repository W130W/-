<template>
  <div class="contact-page">
    <!-- 左侧：通讯录 -->
    <div class="contact-panel">
      <div class="panel-header">
        <h3>通讯录</h3>
        <el-input v-model="keyword" placeholder="搜索姓名/学号..." clearable size="small" style="width:160px" @input="fetchContacts" />
      </div>
      <div class="contact-body">
        <div class="contact-section" v-if="teachers.length">
          <div class="section-label">👨‍🏫 老师（{{ teachers.length }}）</div>
          <div v-for="u in teachers" :key="u.id" class="contact-item" @click="selectedUser = u; showUserDialog = true">
            <div class="contact-avatar teacher-avatar">{{ u.real_name?.charAt(0) }}</div>
            <div class="contact-info">
              <div class="contact-name">{{ u.real_name }}</div>
              <div class="contact-username">@{{ u.username }}</div>
            </div>
          </div>
        </div>
        <div class="contact-section" v-if="students.length">
          <div class="section-label">🎓 学生（{{ students.length }}）</div>
          <div v-for="u in students" :key="u.id" class="contact-item" @click="selectedUser = u; showUserDialog = true">
            <div class="contact-avatar student-avatar">{{ u.real_name?.charAt(0) }}</div>
            <div class="contact-info">
              <div class="contact-name">{{ u.real_name }}</div>
              <div class="contact-username">@{{ u.username }}</div>
            </div>
          </div>
        </div>
        <el-empty v-if="!teachers.length && !students.length" description="暂无联系人" :image-size="60" />
      </div>
    </div>

    <!-- 中间：群聊列表 -->
    <div class="group-panel">
      <div class="panel-header">
        <h3>群聊</h3>
        <div class="header-actions">
          <button v-if="authStore.isStaff" class="icon-btn create-btn" @click="showCreateDialog = true" title="创建群聊">＋</button>
          <button class="icon-btn join-btn" @click="showJoinDialog = true" title="加入群聊">🔗</button>
        </div>
      </div>
      <div class="group-list">
        <div
          v-for="g in groups"
          :key="g.id"
          class="group-item"
          :class="{ active: activeGroup?.id === g.id }"
          @click="openGroup(g)"
        >
          <div class="group-avatar" :style="{ background: g.avatar_color }">
            {{ g.name?.charAt(0) }}
          </div>
          <div class="group-info">
            <div class="group-name-row">
              <span class="group-name">{{ g.name }}</span>
              <span class="group-time">{{ formatTime(g.last_message_at || g.created_at) }}</span>
            </div>
            <div class="group-last-msg">{{ g.last_message || '暂无消息' }}</div>
          </div>
        </div>
        <el-empty v-if="!groups.length" description="还没有群聊" :image-size="60" />
      </div>
    </div>

    <!-- 右侧：聊天窗口 -->
    <div class="chat-panel">
      <template v-if="activeGroup">
        <div class="chat-header">
          <div class="chat-group-info">
            <div class="chat-avatar" :style="{ background: activeGroup.avatar_color }">{{ activeGroup.name?.charAt(0) }}</div>
            <div>
              <div class="chat-name">{{ activeGroup.name }}</div>
              <div class="chat-members">{{ groupDetail?.members?.length || 0 }} 位成员</div>
            </div>
          </div>
          <div class="chat-actions">
            <button class="icon-btn" @click="showDetailDialog = true" title="群详情">👥</button>
            <button v-if="myRole === 'owner'" class="icon-btn danger" @click="handleDissolve" title="解散群聊">🗑️</button>
            <button v-else class="icon-btn" @click="handleLeave" title="退出群聊">🚪</button>
          </div>
        </div>

        <div class="chat-messages" ref="msgContainer" @scroll="handleMsgScroll">
          <div v-if="loadingMore" class="loading-more">加载中...</div>
          <div v-if="noMoreMsg && messages.length > 0" class="no-more-msg">已加载全部消息</div>
          <div v-for="msg in messages" :key="msg.id" class="msg-row" :class="{ mine: msg.user_id === authStore.user?.id }">
            <div v-if="msg.user_id !== authStore.user?.id" class="msg-avatar" :style="{ background: avatarColor(msg.user_role) }">
              {{ msg.real_name?.charAt(0) }}
            </div>
            <div class="msg-bubble-wrap">
              <div v-if="msg.user_id !== authStore.user?.id" class="msg-sender">{{ msg.real_name }}</div>
              <div class="msg-bubble" :class="msg.user_id === authStore.user?.id ? 'bubble-mine' : 'bubble-other'">
                {{ msg.content }}
              </div>
              <div class="msg-time">{{ formatMsgTime(msg.created_at) }}</div>
            </div>
          </div>
          <div v-if="!messages.length" class="chat-empty">发送第一条消息吧 👋</div>
        </div>

        <div class="chat-input-area">
          <el-input
            v-model="inputMsg"
            placeholder="输入消息..."
            @keyup.enter.exact="handleSend"
            :disabled="sending"
          />
          <button class="send-btn" :disabled="!inputMsg.trim() || sending" @click="handleSend">发送</button>
        </div>
      </template>

      <div v-else class="chat-empty-state">
        <div class="empty-icon">💬</div>
        <div class="empty-text">选择一个群聊开始聊天</div>
        <div class="empty-hint">或者创建/加入一个新群聊</div>
      </div>
    </div>

    <!-- 用户详情弹窗 -->
    <el-dialog v-model="showUserDialog" :title="selectedUser?.real_name" width="360px" @close="selectedUser = null">
      <div class="user-detail" v-if="selectedUser">
        <div class="user-detail-avatar" :style="{ background: selectedUser.role === 'teacher' ? '#e6a23c' : '#67c23a' }">
          {{ selectedUser.real_name?.charAt(0) }}
        </div>
        <div class="user-detail-name">{{ selectedUser.real_name }}</div>
        <div class="user-detail-role">{{ selectedUser.role === 'teacher' ? '👨‍🏫 老师' : '🎓 学生' }}</div>
        <div class="user-detail-username">学号/用户名：{{ selectedUser.username }}</div>
      </div>
    </el-dialog>

    <!-- 创建群聊弹窗 -->
    <el-dialog v-model="showCreateDialog" title="创建群聊" width="420px">
      <el-form ref="createFormRef" :model="createForm" label-width="80px">
        <el-form-item label="群名称" required>
          <el-input v-model="createForm.name" placeholder="请输入群名称" />
        </el-form-item>
        <el-form-item label="群简介">
          <el-input v-model="createForm.description" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 加入群聊弹窗 -->
    <el-dialog v-model="showJoinDialog" title="加入群聊" width="380px">
      <div class="join-form">
        <p style="font-size:13px;color:#9ca3af;text-align:center;margin-bottom:16px">请向群主索取6位邀请码</p>
        <el-input v-model="joinCode" placeholder="输入邀请码" size="large" maxlength="6" style="text-align:center;font-size:20px;letter-spacing:6px;font-weight:700" @keyup.enter="handleJoin" />
      </div>
      <template #footer>
        <el-button @click="showJoinDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleJoin">加入</el-button>
      </template>
    </el-dialog>

    <!-- 群详情弹窗 -->
    <el-dialog v-model="showDetailDialog" :title="activeGroup?.name" width="480px">
      <div v-if="groupDetail">
        <div class="detail-invite">
          <span class="detail-label">邀请码</span>
          <span class="detail-code">{{ activeGroup?.invite_code }}</span>
          <button class="copy-btn" @click="copyCode(activeGroup?.invite_code)">复制</button>
          <button v-if="myRole === 'owner'" class="refresh-btn" @click="handleRefreshCode">刷新</button>
        </div>
        <div class="detail-members">
          <div class="detail-label" style="margin-bottom:10px">成员（{{ groupDetail.members.length }}）</div>
          <div class="member-grid">
            <div v-for="m in groupDetail.members" :key="m.id" class="member-item">
              <div class="member-avatar" :style="{ background: avatarColor(m.user_role) }">{{ m.real_name?.charAt(0) }}</div>
              <div class="member-name">{{ m.real_name }}</div>
              <div class="member-role-tag" v-if="m.role === 'owner'">群主</div>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { chatApi } from '@/api'

const authStore = useAuthStore()
const teachers = ref<any[]>([])
const students = ref<any[]>([])
const groups = ref<any[]>([])
const messages = ref<any[]>([])
const activeGroup = ref<any>(null)
const groupDetail = ref<any>(null)
const myRole = ref('')
const selectedUser = ref<any>(null)
const keyword = ref('')
const inputMsg = ref('')
const sending = ref(false)
const submitting = ref(false)
const showCreateDialog = ref(false)
const showJoinDialog = ref(false)
const showDetailDialog = ref(false)
const showUserDialog = ref(false)
const joinCode = ref('')
const msgContainer = ref<HTMLElement>()
const createForm = ref({ name: '', description: '' })
const loadingMore = ref(false)
const noMoreMsg = ref(false)

function avatarColor(role: string) {
  return role === 'teacher' ? '#e6a23c' : role === 'admin' ? '#6366f1' : '#67c23a'
}

function formatTime(t: string) {
  if (!t) return ''
  const d = new Date(t), now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 86400000) return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
}

function formatMsgTime(t: string) {
  if (!t) return ''
  return new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

async function fetchContacts() {
  try {
    const res: any = await chatApi.getContacts({ keyword: keyword.value })
    teachers.value = res.data?.teachers || []
    students.value = res.data?.students || []
  } catch {}
}

async function fetchGroups() {
  try {
    const res: any = await chatApi.getGroups()
    groups.value = res.data || []
  } catch {}
}

async function openGroup(g: any) {
  activeGroup.value = g
  messages.value = []
  lastMsgId.value = 0
  noMoreMsg.value = false
  stopPolling()
  try {
    const [detailRes, msgRes]: any[] = await Promise.all([
      chatApi.getGroupDetail(g.id),
      chatApi.getMessages(g.id, { limit: 50 })
    ])
    groupDetail.value = detailRes.data
    myRole.value = detailRes.data?.my_role || 'member'
    messages.value = msgRes.data || []
    lastMsgId.value = messages.value.length > 0 ? messages.value[messages.value.length - 1].id : 0
    await nextTick()
    scrollToBottom()
    startPolling()
  } catch {}
}

function scrollToBottom() {
  if (msgContainer.value) msgContainer.value.scrollTop = msgContainer.value.scrollHeight
}

// 上拉加载更多历史消息
async function handleMsgScroll() {
  if (!msgContainer.value || loadingMore.value || noMoreMsg.value) return
  if (msgContainer.value.scrollTop > 60) return // 只在接近顶部时触发
  const firstId = messages.value[0]?.id
  if (!firstId) return
  loadingMore.value = true
  try {
    const res: any = await chatApi.getMessages(activeGroup.value.id, { before_id: firstId, limit: 30 })
    const older: any[] = res.data || []
    if (older.length === 0) { noMoreMsg.value = true; return }
    const prevHeight = msgContainer.value.scrollHeight
    messages.value = [...older, ...messages.value]
    await nextTick()
    // 保持滚动位置不跳动
    msgContainer.value.scrollTop = msgContainer.value.scrollHeight - prevHeight
  } finally { loadingMore.value = false }
}

async function handleSend() {
  if (!inputMsg.value.trim() || !activeGroup.value) return
  sending.value = true
  try {
    const res: any = await chatApi.sendMessage(activeGroup.value.id, inputMsg.value.trim())
    messages.value.push(res.data)
    inputMsg.value = ''
    await nextTick()
    scrollToBottom()
    fetchGroups() // 更新最后一条消息
  } finally { sending.value = false }
}

async function handleCreate() {
  if (!createForm.value.name.trim()) { ElMessage.warning('请输入群名称'); return }
  submitting.value = true
  try {
    const res: any = await chatApi.createGroup(createForm.value)
    ElMessage.success(`群聊创建成功，邀请码：${res.data.invite_code}`)
    showCreateDialog.value = false
    createForm.value = { name: '', description: '' }
    fetchGroups()
  } finally { submitting.value = false }
}

async function handleJoin() {
  if (!joinCode.value.trim()) { ElMessage.warning('请输入邀请码'); return }
  submitting.value = true
  try {
    const res: any = await chatApi.joinGroup(joinCode.value.trim())
    ElMessage.success(res.message)
    showJoinDialog.value = false
    joinCode.value = ''
    fetchGroups()
  } finally { submitting.value = false }
}

async function handleLeave() {
  await ElMessageBox.confirm('确定退出该群聊吗？', '提示', { type: 'warning' })
  await chatApi.leaveGroup(activeGroup.value.id)
  ElMessage.success('已退出群聊')
  activeGroup.value = null
  fetchGroups()
}

async function handleDissolve() {
  await ElMessageBox.confirm('解散后所有消息将被删除，确定解散吗？', '解散群聊', { type: 'error', confirmButtonText: '确定解散' })
  await chatApi.dissolveGroup(activeGroup.value.id)
  ElMessage.success('群聊已解散')
  activeGroup.value = null
  fetchGroups()
}

async function handleRefreshCode() {
  const res: any = await chatApi.refreshCode(activeGroup.value.id)
  activeGroup.value.invite_code = res.data.invite_code
  ElMessage.success('邀请码已刷新')
}

function copyCode(code: string) {
  navigator.clipboard.writeText(code).then(() => ElMessage.success(`邀请码 ${code} 已复制`)).catch(() => ElMessage.info(`邀请码：${code}`))
}

// 轮询：每3秒拉取当前群的新消息
let pollTimer: ReturnType<typeof setInterval> | null = null
let lastMsgId = ref(0)

async function pollMessages() {
  if (!activeGroup.value) return
  try {
    const res: any = await chatApi.getMessages(activeGroup.value.id, { limit: 20 })
    const newMsgs: any[] = res.data || []
    if (newMsgs.length === 0) return
    const latestId = newMsgs[newMsgs.length - 1]?.id || 0
    if (latestId > lastMsgId.value) {
      // 有新消息，追加不重复的部分
      const existingIds = new Set(messages.value.map((m: any) => m.id))
      const toAdd = newMsgs.filter((m: any) => !existingIds.has(m.id))
      if (toAdd.length > 0) {
        messages.value.push(...toAdd)
        lastMsgId.value = latestId
        await nextTick()
        scrollToBottom()
        // 更新群列表最后一条消息
        const g = groups.value.find((g: any) => g.id === activeGroup.value?.id)
        if (g) { g.last_message = toAdd[toAdd.length - 1].content; g.last_message_at = toAdd[toAdd.length - 1].created_at }
      }
    }
  } catch {}
}

function startPolling() {
  stopPolling()
  pollTimer = setInterval(pollMessages, 3000)
}

function stopPolling() {
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null }
}

import { onUnmounted } from 'vue'
onUnmounted(stopPolling)

onMounted(() => { fetchContacts(); fetchGroups() })
</script>

<style scoped>
.contact-page {
  display: grid;
  grid-template-columns: 240px 280px 1fr;
  height: calc(100vh - 104px);
  gap: 0;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
}

@media (max-width: 900px) {
  .contact-page {
    grid-template-columns: 200px 1fr;
    height: calc(100vh - 84px);
  }
  .contact-panel { display: none; }
}

@media (max-width: 600px) {
  .contact-page {
    grid-template-columns: 1fr;
  }
  .group-panel { display: none; }
  .group-panel.show-mobile { display: flex; }
}

.contact-panel, .group-panel {
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  padding: 16px;
  border-bottom: 1px solid var(--border-light);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.panel-header h3 { font-size: 15px; font-weight: 700; color: var(--text-primary); }

.contact-body { flex: 1; overflow-y: auto; padding: 8px 0; }
.contact-section { margin-bottom: 8px; }
.section-label { font-size: 11px; color: var(--text-muted); font-weight: 600; padding: 8px 16px 4px; text-transform: uppercase; letter-spacing: 0.5px; }
.contact-item { display: flex; align-items: center; gap: 10px; padding: 10px 16px; cursor: pointer; transition: background 0.15s; }
.contact-item:hover { background: var(--bg-section); }
.contact-avatar { width: 36px; height: 36px; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600; color: #fff; flex-shrink: 0; }
.teacher-avatar { background: var(--accent-amber); }
.student-avatar { background: var(--success); }
.contact-name { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.contact-username { font-size: 11px; color: var(--text-muted); }

.header-actions { display: flex; gap: 6px; }
.icon-btn { width: 30px; height: 30px; border: none; border-radius: var(--radius-sm); cursor: pointer; font-size: 14px; transition: all 0.15s; background: var(--bg-section); color: var(--text-primary); }
.icon-btn:hover { background: var(--brand-primary); color: #fff; }
.icon-btn.danger:hover { background: var(--danger); }
.create-btn { background: var(--brand-primary); color: #fff; font-size: 18px; font-weight: 300; }
.join-btn { background: #eff6ff; color: var(--brand-primary); }

.group-list { flex: 1; overflow-y: auto; }
.group-item { display: flex; align-items: center; gap: 12px; padding: 12px 16px; cursor: pointer; transition: background 0.15s; border-bottom: 1px solid var(--border-light); }
.group-item:hover, .group-item.active { background: #eff6ff; }
.group-avatar { width: 44px; height: 44px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 600; color: #fff; flex-shrink: 0; }
.group-info { flex: 1; min-width: 0; }
.group-name-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px; }
.group-name { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.group-time { font-size: 11px; color: var(--text-muted); }
.group-last-msg { font-size: 12px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.chat-panel { display: flex; flex-direction: column; overflow: hidden; background: var(--bg-section); }
.chat-header { padding: 14px 20px; background: var(--bg-card); border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; }
.chat-group-info { display: flex; align-items: center; gap: 12px; }
.chat-avatar { width: 40px; height: 40px; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; color: #fff; }
.chat-name { font-size: 15px; font-weight: 700; color: var(--text-primary); }
.chat-members { font-size: 12px; color: var(--text-muted); }
.chat-actions { display: flex; gap: 6px; }

.chat-messages { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.chat-empty { text-align: center; color: var(--text-muted); font-size: 13px; margin: auto; }
.loading-more { text-align: center; font-size: 12px; color: var(--text-muted); padding: 8px; }
.no-more-msg { text-align: center; font-size: 11px; color: var(--text-muted); padding: 6px; }

.msg-row { display: flex; align-items: flex-end; gap: 8px; }
.msg-row.mine { flex-direction: row-reverse; }
.msg-avatar { width: 32px; height: 32px; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; color: #fff; flex-shrink: 0; }
.msg-bubble-wrap { display: flex; flex-direction: column; max-width: 65%; }
.msg-row.mine .msg-bubble-wrap { align-items: flex-end; }
.msg-sender { font-size: 11px; color: var(--text-muted); margin-bottom: 3px; padding-left: 4px; }
.msg-bubble { padding: 10px 14px; border-radius: var(--radius-md); font-size: 14px; line-height: 1.5; word-break: break-word; }
.bubble-other { background: var(--bg-card); color: var(--text-primary); border-radius: 4px var(--radius-md) var(--radius-md) var(--radius-md); box-shadow: var(--shadow-sm); }
.bubble-mine { background: var(--brand-primary); color: #fff; border-radius: var(--radius-md) 4px var(--radius-md) var(--radius-md); }
.msg-time { font-size: 10px; color: var(--text-muted); margin-top: 3px; padding: 0 4px; }

.chat-input-area { padding: 12px 16px; background: var(--bg-card); border-top: 1px solid var(--border-color); display: flex; gap: 10px; flex-shrink: 0; }
.send-btn { background: var(--brand-primary); border: none; color: #fff; padding: 0 20px; border-radius: var(--radius-sm); font-size: 14px; font-weight: 600; cursor: pointer; transition: opacity 0.15s; white-space: nowrap; }
.send-btn:disabled { background: var(--border-color); color: var(--text-muted); cursor: not-allowed; }
.send-btn:not(:disabled):hover { opacity: 0.9; }

.chat-empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; gap: 10px; }
.empty-icon { font-size: 56px; opacity: 0.3; }
.empty-text { font-size: 16px; font-weight: 600; color: var(--text-muted); }
.empty-hint { font-size: 13px; color: var(--text-muted); }

.user-detail { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 16px 0; }
.user-detail-avatar { width: 72px; height: 72px; border-radius: 18px; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 700; color: #fff; }
.user-detail-name { font-size: 20px; font-weight: 700; color: var(--text-primary); }
.user-detail-role { font-size: 14px; color: var(--text-secondary); }
.user-detail-username { font-size: 13px; color: var(--text-muted); }

/* 群详情 */
.detail-invite { display: flex; align-items: center; gap: 10px; padding: 14px 16px; background: #f8f8ff; border-radius: 10px; margin-bottom: 16px; }
.detail-label { font-size: 12px; color: #9ca3af; font-weight: 600; }
.detail-code { font-size: 22px; font-weight: 800; color: #6366f1; letter-spacing: 4px; font-family: monospace; flex: 1; }
.copy-btn, .refresh-btn { padding: 5px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; border: none; transition: all 0.2s; }
.copy-btn { background: #6366f1; color: #fff; }
.refresh-btn { background: #f0f0ff; color: #6366f1; }
.member-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(80px, 1fr)); gap: 12px; }
.member-item { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.member-avatar { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; color: #fff; }
.member-name { font-size: 12px; color: #374151; text-align: center; }
.member-role-tag { font-size: 10px; background: #fef3c7; color: #d97706; padding: 1px 6px; border-radius: 10px; }

/* 加入群聊 */
.join-form { padding: 8px 0; }
</style>