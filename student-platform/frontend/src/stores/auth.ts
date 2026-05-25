import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

interface User {
  id: number
  username: string
  real_name: string
  role: 'student' | 'teacher' | 'admin' | 'principal' | 'department_head'
  department_id?: number | null
  direction?: string | null
  school_name?: string | null
  department_name?: string | null
  gender?: string | null
  phone?: string | null
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'))
  const user = ref<User | null>(JSON.parse(localStorage.getItem('user') || 'null'))

  const isLoggedIn = computed(() => !!token.value)
  const isStudent = computed(() => user.value?.role === 'student')
  const isTeacher = computed(() => user.value?.role === 'teacher')
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isPrincipal = computed(() => user.value?.role === 'principal')
  const isDepartmentHead = computed(() => user.value?.role === 'department_head')
  const isStaff = computed(() => ['teacher', 'admin', 'principal', 'department_head'].includes(user.value?.role || ''))

  function setAuth(newToken: string, newUser: User) {
    token.value = newToken
    user.value = newUser
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(newUser))
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  return { token, user, isLoggedIn, isStudent, isTeacher, isAdmin, isPrincipal, isDepartmentHead, isStaff, setAuth, logout }
})
