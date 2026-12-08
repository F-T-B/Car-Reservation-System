<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const employeeId = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)

const togglePassword = () => {
  showPassword.value = !showPassword.value
}

const handleLogin = async () => {
  if (!employeeId.value || !password.value) {
    alert('กรุณากรอกรหัสพนักงานและรหัสผ่าน')
    return
  }
  const success = await authStore.login(employeeId.value, password.value, rememberMe.value)
  if (success) {
    router.push('/calendar')
  }
}
</script>

<template>
  <div class="page-wrapper">
    <div class="top-bg">
      <div class="circle-top-right"></div>
      <div class="circle-bottom-left"></div>
    </div>

    <main class="main-container">
      <header class="header-section">
        <div class="logo-circle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="logo-icon">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>

        <h1 class="system-title">ระบบบริหารยานพาหนะส่วนกลาง</h1>
        <p class="system-subtitle">
          จองรถยนต์ราชการเพื่อการเดินทางปฏิบัติงาน ตรวจสอบสถานะคำขอ และดูประวัติการใช้รถได้จากระบบเดียว
        </p>

        <div class="feature-cards">
          <div class="feature-card">
            <div class="feature-icon-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </div>
            <span>จองรถล่วงหน้า</span>
          </div>

          <div class="feature-card">
            <div class="feature-icon-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
              </svg>
            </div>
            <span>ติดตามสถานะคำขอ</span>
          </div>

          <div class="feature-card">
            <div class="feature-icon-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
            <span>เพิ่มผู้ร่วมเดินทาง</span>
          </div>
        </div>
      </header>

      <section class="login-card">
        <h2 class="login-title">เข้าสู่ระบบ</h2>
        <p class="login-subtitle">ใช้รหัสพนักงานและรหัสผ่านของกระทรวงสาธารณสุข</p>

        <div v-if="authStore.errorMessage" class="error-banner">
          {{ authStore.errorMessage }}
        </div>

        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-group">
            <label for="employeeId">รหัสพนักงาน</label>
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <input
                id="employeeId"
                v-model="employeeId"
                type="text"
                placeholder="เช่น 67160068"
                :disabled="authStore.isLoading"
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label for="password">รหัสผ่าน</label>
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <input
                id="password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="กรอกรหัสผ่าน"
                :disabled="authStore.isLoading"
                required
              />
              <button
                type="button"
                class="toggle-password-btn"
                @click="togglePassword"
                :disabled="authStore.isLoading"
              >
                {{ showPassword ? 'ซ่อน' : 'แสดง' }}
              </button>
            </div>
          </div>

          <div class="form-options">
            <label class="checkbox-label">
              <input type="checkbox" v-model="rememberMe" :disabled="authStore.isLoading" />
              <span>จดจำฉันไว้</span>
            </label>
            <a href="#" class="forgot-link" @click.prevent>ลืมรหัสผ่าน?</a>
          </div>

          <button type="submit" class="submit-btn" :disabled="authStore.isLoading">
            {{ authStore.isLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' }}
          </button>
        </form>

        <div class="divider"><span>หรือ</span></div>

        <p class="support-text">
          มีปัญหาในการเข้าใช้งาน? ติดต่อศูนย์เทคโนโลยีสารสนเทศ
          <a href="tel:1234" class="support-phone">โทร. 1234</a>
        </p>
      </section>
    </main>

    <footer class="footer">
      <p class="footer-main">ระบบบริหารยานพาหนะส่วนกลาง กระทรวงสาธารณสุข</p>
      <p class="footer-sub">สงวนลิขสิทธิ์ © กระทรวงสาธารณสุข</p>
    </footer>
  </div>
</template>

<style scoped>
.page-wrapper {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background-color: #f4f7f6;
  font-family: 'Prompt', 'Sarabun', sans-serif;
  position: relative;
  overflow-x: hidden;
  color: #1f2937;
}
.top-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 290px;
  background-color: #d9ece4;
  z-index: 0;
  overflow: hidden;
}
.circle-top-right {
  position: absolute;
  top: -80px;
  right: -60px;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.25);
}
.circle-bottom-left {
  position: absolute;
  bottom: -100px;
  left: -80px;
  width: 240px;
  height: 240px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.25);
}
.main-container {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1.25rem 1rem;
}
.header-section {
  text-align: center;
  max-width: 680px;
  margin-bottom: 1.25rem;
}
.logo-circle {
  width: 60px;
  height: 60px;
  background-color: #0b462e;
  border-radius: 50%;
  margin: 0 auto 0.65rem;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(11, 70, 46, 0.2);
  border: 2px solid #ffffff;
}
.logo-icon {
  width: 30px;
  height: 30px;
  color: #ffffff;
}
.system-title {
  font-size: 1.45rem;
  font-weight: 700;
  color: #0d3b28;
  margin: 0 0 0.3rem;
}
.system-subtitle {
  font-size: 0.825rem;
  color: #3d6353;
  margin: 0 0 1rem;
}
.feature-cards {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  flex-wrap: wrap;
}
.feature-card {
  background-color: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 10px;
  padding: 0.5rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
  font-size: 0.8rem;
  font-weight: 500;
}
.feature-icon-box {
  width: 26px;
  height: 26px;
  background-color: #e6f2ed;
  color: #147a55;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.feature-icon-box svg {
  width: 15px;
  height: 15px;
}
.login-card {
  background-color: #ffffff;
  width: 100%;
  max-width: 400px;
  border-radius: 14px;
  padding: 1.5rem 1.75rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
}
.login-title {
  text-align: center;
  font-size: 1.25rem;
  font-weight: 700;
  color: #0d3b28;
  margin: 0 0 0.2rem;
}
.login-subtitle {
  text-align: center;
  font-size: 0.8rem;
  color: #6b7280;
  margin: 0 0 1.25rem;
}
.error-banner {
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  font-size: 0.8rem;
  margin-bottom: 1rem;
  text-align: center;
}
.form-group {
  margin-bottom: 0.9rem;
}
.form-group label {
  display: block;
  font-size: 0.825rem;
  font-weight: 500;
  color: #374151;
  margin-bottom: 0.3rem;
}
.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}
.input-icon {
  position: absolute;
  left: 11px;
  width: 16px;
  height: 16px;
  color: #147a55;
  pointer-events: none;
}
.input-wrapper input {
  width: 100%;
  padding: 0.55rem 0.75rem 0.55rem 2.25rem;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 0.85rem;
  font-family: inherit;
  box-sizing: border-box;
}
.input-wrapper input:focus {
  outline: none;
  border-color: #147a55;
  box-shadow: 0 0 0 3px rgba(20, 122, 85, 0.12);
}
.toggle-password-btn {
  position: absolute;
  right: 10px;
  background: none;
  border: none;
  color: #6b7280;
  font-size: 0.75rem;
  font-family: inherit;
  cursor: pointer;
}
.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.1rem;
  font-size: 0.8rem;
}
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: #4b5563;
  cursor: pointer;
}
.checkbox-label input[type='checkbox'] {
  accent-color: #147a55;
  width: 14px;
  height: 14px;
}
.forgot-link {
  color: #147a55;
  text-decoration: none;
  font-weight: 500;
}
.submit-btn {
  width: 100%;
  padding: 0.65rem;
  background-color: #147a55;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.submit-btn:hover:not(:disabled) {
  background-color: #0f6244;
}
.submit-btn:disabled {
  background-color: #6ee7b7;
  cursor: not-allowed;
}
.divider {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 1rem 0 0.75rem;
  color: #9ca3af;
  font-size: 0.75rem;
}
.divider::before,
.divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid #e5e7eb;
}
.divider span {
  padding: 0 0.6rem;
}
.support-text {
  text-align: center;
  font-size: 0.75rem;
  color: #6b7280;
  margin: 0;
}
.support-phone {
  color: #147a55;
  font-weight: 600;
  text-decoration: none;
}
.footer {
  background-color: #0b3624;
  color: #ffffff;
  text-align: center;
  padding: 0.75rem 1rem;
  position: relative;
  z-index: 1;
}
.footer-main {
  font-size: 0.8rem;
  font-weight: 500;
  margin: 0 0 0.15rem;
}
.footer-sub {
  font-size: 0.7rem;
  color: #8bb5a3;
  margin: 0;
}
</style>