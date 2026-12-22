/* =================================
   REPLIK - AUTH HELPER
   بعد از config.js لود شود.
   توکن ورود را نگه می‌دارد؛ در صفحه‌های محافظت‌شده (مثل داشبورد) استفاده کن:

     <script src="../js/config.js"></script>
     <script src="../js/auth.js"></script>
     <script>Auth.requireAuth().then(user => { if (user) showPage(user); });</script>
================================= */

const Auth = (() => {
  const KEY = "replik_token";
  const LEGACY_KEY = "madar_token";
  const LOGIN_PAGE = "https://rjrbyjtj-creator.github.io/REPLIK-F/";

  function read(store) {
    try {
      const current = store.getItem(KEY);
      if (current) return current;
      const legacy = store.getItem(LEGACY_KEY);
      if (legacy) {
        store.setItem(KEY, legacy);
        store.removeItem(LEGACY_KEY);
        return legacy;
      }
      return null;
    } catch { return null; }
  }

  function get() {
    return read(localStorage) || read(sessionStorage);
  }

  function clear() {
    try { localStorage.removeItem(KEY); localStorage.removeItem(LEGACY_KEY); } catch {}
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(LEGACY_KEY); } catch {}
  }

  /** remember = true → بعد از بستن مرورگر هم می‌ماند؛ false → فقط تا بستن تب. */
  function save(token, remember = true) {
    clear();
    if (!token) return;
    try { (remember ? localStorage : sessionStorage).setItem(KEY, token); } catch {}
  }

  function headers() {
    const token = get();
    return token ? { Authorization: "Bearer " + token } : {};
  }

  /** کاربر فعلی را از سرور می‌گیرد؛ اگر وارد نشده یا توکن منقضی باشد null. */
  async function me(signal) {
    if (!get()) return null;
    // Profile is used to decide whether protected pages should load cloud data.
    // Avoid conditional-cache 304 responses: they have no JSON body and are not res.ok.
    let res = await fetch(API.profile, {
      headers: headers(),
      signal,
      cache: "no-store",
    });
    // Retry if an intermediary still returns a body-less 304 response.
    if (res.status === 304) {
      res = await fetch(API.profile, { headers: headers(), signal, cache: "reload" });
    }
    if (res.status === 401) { clear(); return null; }
    if (!res.ok) throw new Error("PROFILE_REQUEST_FAILED");
    return (await res.json()).user;
  }

  /** اگر کاربر وارد نشده باشد به صفحه‌ی ورود می‌فرستد. */
  async function requireAuth(loginPage = LOGIN_PAGE) {
    if (!get()) { location.replace(loginPage); return null; }
    try {
      const user = await me();
      if (!user) location.replace(loginPage);
      return user;
    } catch {
      return null; // سرور در دسترس نیست؛ کاربر را بیرون نمی‌اندازیم.
    }
  }

  function logout(loginPage = LOGIN_PAGE) {
    clear();
    location.replace(loginPage);
  }

  return Object.freeze({ save, get, clear, headers, me, requireAuth, logout });
})();