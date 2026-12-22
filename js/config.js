/* =================================
   REPLIK - FRONTEND CONFIGURATION
================================= */

/* آدرس بک‌اند عمومی سایت */
const API_BASE_URL = "https://madar-jmy5.onrender.com/api";

/* سرویس ثبت‌نام و ارسال/تأیید کد ایمیل روی Railway */
const AUTH_API_BASE_URL = "https://madar-railway-production-04ec2fc5.up.railway.app/api";

const API = Object.freeze({
  // Authentication
  // Registration: email on Railway, Telegram on Render
  sendCode: `${AUTH_API_BASE_URL}/auth/register/send-code`,
  sendCodeTelegram: `${API_BASE_URL}/auth/register/send-code`,
  verify: `${AUTH_API_BASE_URL}/auth/register/verify`,
  verifyTelegram: `${API_BASE_URL}/auth/register/verify`,
  login: `${API_BASE_URL}/auth/login`,
  // Login OTP: email on Railway, Telegram on Render
  loginCodeSend: `${AUTH_API_BASE_URL}/auth/login/send-code`,
  loginCodeSendTelegram: `${API_BASE_URL}/auth/login/send-code`,
  loginCodeVerify: `${AUTH_API_BASE_URL}/auth/login/verify-code`,
  loginCodeVerifyTelegram: `${API_BASE_URL}/auth/login/verify-code`,

  // Password recovery
  // Password recovery: email on Railway, Telegram on Render
  forgotPassword: `${AUTH_API_BASE_URL}/auth/forgot-password/send-code`,
  forgotPasswordTelegram: `${API_BASE_URL}/auth/forgot-password/send-code`,
  resetPassword: `${AUTH_API_BASE_URL}/auth/forgot-password/reset`,
  resetPasswordTelegram: `${API_BASE_URL}/auth/forgot-password/reset`,
  forgotPasswordVerify: `${AUTH_API_BASE_URL}/auth/forgot-password/verify-code`,
  forgotPasswordVerifyTelegram: `${API_BASE_URL}/auth/forgot-password/verify-code`,

  // User
  profile: `${API_BASE_URL}/users/me`,
  plans: `${API_BASE_URL}/plans`,
  academicHistory: `${API_BASE_URL}/academic-history`,
  exams: `${AUTH_API_BASE_URL}/exams`,

  // مراحل نوار پیشرفت بعد از تأیید کد
  createAccount: "",
  runTasks: "",
  saveProfile: "",
  prepare: "",

  // Dashboard دانش‌آموز / کاربر عادی
  dashboard: "../داشبورد/رستا _ فضای کار (1).html",

  // پنل مدیریت — بعد از ورود با نقش admin
  adminDashboard: "https://rjrbyjtj-creator.github.io/REPLIK-F/admin/",
});

const API_CONFIG = Object.freeze({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

/* بارگذاری خودکار تم فعال سایت */
(function () {
  /* صفحات با پوستهٔ مستقل نباید بستهٔ تم سراسری/سروری را دریافت کنند. */
  if (document.documentElement && document.documentElement.hasAttribute("data-theme-lock")) return;
  if (window.__replikThemeLoaded) return;
  window.__replikThemeLoaded = true;
  var src = "../js/theme.js";
  try {
    var scripts = document.getElementsByTagName("script");
    for (var i = 0; i < scripts.length; i++) {
      var s = scripts[i].src || "";
      if (s.indexOf("config.js") !== -1) {
        src = s.replace(/config\.js(\?.*)?$/, "theme.js");
        break;
      }
    }
  } catch (e) {}
  var el = document.createElement("script");
  el.src = src;
  el.async = true;
  document.head.appendChild(el);
})();
