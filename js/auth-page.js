(() => {
  'use strict';
  const API_ROOT = typeof API_BASE_URL !== 'undefined' ? API_BASE_URL : 'https://madar-jmy5.onrender.com/api';
  const RAILWAY_ROOT = typeof AUTH_API_BASE_URL !== 'undefined' ? AUTH_API_BASE_URL : 'https://madar-railway-production-04ec2fc5.up.railway.app/api';
  const $ = (id) => document.getElementById(id);
  const loginPanel = $('panel-login');
  const registerPanel = $('panel-register');
  const loginForm = loginPanel.querySelector('form');
  const registerForm = registerPanel.querySelector('form');
  const quickOtp = loginPanel.querySelector('.quick-btn');
  if (new URLSearchParams(location.search).get('from') === 'mobile') {
    document.querySelector('.back-home-link')?.setAttribute('href', '/Madar-F/mobile/');
  }
  const remember = () => $('remember-me')?.checked !== false;
  const PREFS_KEY = 'replik_workspace_prefs_v2';

  function readPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); }
    catch (_) { return {}; }
  }

  function applyMode(mode, persist = false) {
    const light = mode === 'Light';
    document.documentElement.classList.toggle('light', light);
    document.documentElement.classList.toggle('dark', !light);
    const button = $('codexThemeBtn');
    const label = $('codexThemeLabel');
    if (button) button.setAttribute('aria-pressed', light ? 'true' : 'false');
    if (label) label.textContent = light ? 'حالت تیره' : 'حالت روشن';
    if (persist) {
      try {
        const prefs = readPrefs();
        prefs.settings = { ...(prefs.settings || {}), colorMode: light ? 'Light' : 'Dark' };
        localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
      } catch (_) {}
    }
  }

  const prefs = readPrefs();
  const savedMode = prefs.settings?.colorMode === 'Light' ? 'Light' : 'Dark';
  applyMode(savedMode);
  $('codexThemeBtn')?.addEventListener('click', () => {
    applyMode(document.documentElement.classList.contains('light') ? 'Dark' : 'Light', true);
  });

  $('toRegister')?.addEventListener('click', () => {
    loginPanel.hidden = true;
    registerPanel.hidden = false;
    $('reg-name')?.focus();
  });
  $('toLogin')?.addEventListener('click', () => {
    registerPanel.hidden = true;
    loginPanel.hidden = false;
    $('login-user')?.focus();
  });
  if (location.hash === '#register') {
    loginPanel.hidden = true;
    registerPanel.hidden = false;
  }

  document.querySelectorAll('.eye-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const input = $(button.dataset.toggle);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.setAttribute('aria-pressed', show ? 'true' : 'false');
    });
  });

  const setStatus = (form, message, error = false) => {
    let node = form.querySelector('[data-auth-status]');
    if (!node) {
      node = document.createElement('div');
      node.dataset.authStatus = '1';
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      node.style.cssText = 'margin-top:12px;padding:11px 13px;border-radius:12px;font-size:13px;line-height:1.8;display:none;text-align:center';
      form.appendChild(node);
    }
    node.textContent = message;
    node.style.display = 'block';
    node.style.background = error ? 'rgba(220,70,70,.12)' : 'rgba(55,160,120,.12)';
    node.style.color = error ? '#d96b6b' : '#15966b';
  };

  async function request(url, payload) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      throw new Error(data.message || 'درخواست انجام نشد. دوباره تلاش کن.');
    }
    return data;
  }

  function finish(data) {
    if (!data?.token) throw new Error('توکن ورود از سرور دریافت نشد.');
    Auth.save(data.token, remember());
    try { if (data.user) localStorage.setItem('replik_user', JSON.stringify(data.user)); } catch (_) {}
    location.href = '/Madar-F/ai/codex_workspace_settings%20(2).html';
  }

  function openDialog(title, description, fields, onSubmit) {
    $('replik-auth-dialog')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'replik-auth-dialog';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(5,12,24,.72);backdrop-filter:blur(8px);display:grid;place-items:center;padding:20px;overflow:auto';
    const panel = document.createElement('section');
    panel.dir = 'rtl';
    panel.style.cssText = 'width:min(440px,100%);background:var(--bg-surface);color:var(--text-primary);border:1px solid var(--border-strong);border-radius:22px;padding:26px;box-shadow:0 24px 80px rgba(0,0,0,.35);font-family:inherit';
    const heading = document.createElement('h2');
    heading.textContent = title;
    heading.style.cssText = 'font-size:20px;margin:0 0 8px;font-weight:800';
    const paragraph = document.createElement('p');
    paragraph.textContent = description;
    paragraph.style.cssText = 'font-size:13px;line-height:1.9;color:var(--text-secondary);margin:0 0 18px';
    const form = document.createElement('form');
    form.style.cssText = 'display:grid;gap:12px';
    const controls = {};
    fields.forEach((field) => {
      const wrap = document.createElement('label');
      wrap.style.cssText = 'display:grid;gap:7px;font-size:13px';
      const caption = document.createElement('span');
      caption.textContent = field.label;
      const input = document.createElement('input');
      input.type = field.type || 'text';
      input.placeholder = field.placeholder || '';
      input.autocomplete = field.autocomplete || 'off';
      input.required = true;
      if (field.maxlength) input.maxLength = field.maxlength;
      if (field.inputmode) input.inputMode = field.inputmode;
      input.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid var(--border-strong);background:var(--bg-main);color:var(--text-primary);border-radius:12px;padding:13px 14px;font:inherit;outline:none;direction:ltr;text-align:left';
      wrap.append(caption, input);
      form.append(wrap);
      controls[field.name] = input;
    });
    const status = document.createElement('div');
    status.style.cssText = 'display:none;font-size:13px;line-height:1.8;color:#d96b6b';
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = 'ادامه';
    submit.style.cssText = 'border:0;border-radius:12px;padding:13px 16px;background:var(--btn-primary-bg);color:var(--btn-primary-text);font:inherit;font-weight:700;cursor:pointer';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'انصراف';
    cancel.style.cssText = 'border:1px solid var(--border-strong);border-radius:12px;padding:11px;background:transparent;color:inherit;font:inherit;cursor:pointer';
    cancel.addEventListener('click', () => overlay.remove());
    form.append(status, submit, cancel);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      status.style.display = 'none';
      submit.disabled = true;
      submit.textContent = 'در حال بررسی…';
      try {
        await onSubmit(Object.fromEntries(Object.entries(controls).map(([key, input]) => [key, input.value.trim()])), status, submit, overlay);
      } catch (error) {
        status.textContent = error.message || 'خطایی رخ داد.';
        status.style.display = 'block';
      } finally {
        submit.disabled = false;
        submit.textContent = 'ادامه';
      }
    });
    panel.append(heading, paragraph, form);
    overlay.append(panel);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) overlay.remove();
    });
    document.body.append(overlay);
    Object.values(controls)[0]?.focus();
    return { overlay, controls, status, submit, form };
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const user = $('login-user').value.trim();
    const pass = $('login-pass').value;
    if (!user || !pass) return setStatus(loginForm, 'ایمیل/نام کاربری و رمز عبور را وارد کن.', true);
    const button = loginForm.querySelector('.cyan-submit');
    button.disabled = true;
    button.textContent = 'در حال ورود…';
    try {
      const data = await request(API_ROOT + '/auth/login', { type: 'id', user, pass, remember: remember() });
      finish(data);
    } catch (error) {
      setStatus(loginForm, error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = 'ورود به حساب';
    }
  });

  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = $('reg-name').value.trim();
    const email = $('reg-email').value.trim().toLowerCase();
    const pass = $('reg-pass').value;
    if (name.length < 2 || !email || pass.length < 6) {
      return setStatus(registerForm, 'نام، ایمیل معتبر و رمز حداقل ۶ کاراکتری را وارد کن.', true);
    }
    const button = registerForm.querySelector('.cyan-submit');
    button.disabled = true;
    button.textContent = 'در حال ارسال کد…';
    try {
      await request(RAILWAY_ROOT + '/auth/register/send-code', { name, email, pass, channel: 'email' });
      setStatus(registerForm, 'کد تأیید به ایمیلت ارسال شد.');
      openDialog('تأیید ایمیل', 'کد شش‌رقمی ارسال‌شده به ' + email + ' را وارد کن.', [
        { name: 'code', label: 'کد تأیید ایمیل', placeholder: '123456', inputmode: 'numeric', maxlength: 6 }
      ], async (values, status, submit, overlay) => {
        const data = await request(RAILWAY_ROOT + '/auth/register/verify', { email, code: values.code });
        overlay.remove();
        finish(data);
      });
    } catch (error) {
      setStatus(registerForm, error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = 'ثبت‌نام رایگان';
    }
  });

  quickOtp?.addEventListener('click', () => {
    const dialog = openDialog('ورود با کد یک‌بارمصرف', 'کد ورود را از طریق ایمیل یا تلگرام دریافت کن.', [
      { name: 'identifier', label: 'ایمیل یا نام کاربری تلگرام', placeholder: 'name@example.com یا @username' }
    ], async (values, status, submit, overlay) => {
      const channel = overlay.querySelector('[data-channel]')?.value || 'email';
      const base = channel === 'email' ? RAILWAY_ROOT : API_ROOT;
      await request(base + '/auth/login/send-code', { identifier: values.identifier, channel });
      overlay.remove();
      openDialog('کد ورود را وارد کن', 'کد شش‌رقمی به ' + (channel === 'email' ? 'ایمیل ثبت‌شده' : 'تلگرام متصل به حساب') + ' ارسال شد.', [
        { name: 'code', label: 'کد یک‌بارمصرف', placeholder: '123456', inputmode: 'numeric', maxlength: 6 }
      ], async (values2, status2, submit2, overlay2) => {
        const data = await request(base + '/auth/login/verify-code', {
          identifier: values.identifier, channel, code: values2.code, remember: remember()
        });
        overlay2.remove();
        finish(data);
      });
    });
    const selectLabel = document.createElement('label');
    selectLabel.style.cssText = 'display:grid;gap:7px;font-size:13px';
    const caption = document.createElement('span');
    caption.textContent = 'روش دریافت کد';
    const select = document.createElement('select');
    select.dataset.channel = '1';
    select.style.cssText = 'padding:12px;border-radius:12px;background:var(--bg-main);color:var(--text-primary);border:1px solid var(--border-strong);font:inherit';
    select.innerHTML = '<option value="email">ایمیل</option><option value="telegram">تلگرام (حساب متصل)</option>';
    selectLabel.append(caption, select);
    dialog.form.insertBefore(selectLabel, dialog.form.firstChild);
  });

  loginPanel.querySelector('.forgot-link')?.addEventListener('click', (event) => {
    event.preventDefault();
    const dialog = openDialog('بازیابی رمز عبور', 'روش دریافت کد بازیابی را انتخاب کن و ایمیل یا نام کاربری تلگرام متصل را وارد کن.', [
      { name: 'identifier', label: 'ایمیل یا نام کاربری تلگرام', placeholder: 'name@example.com یا @username' }
    ], async (values, status, submit, overlay) => {
      const channel = overlay.querySelector('[data-channel]')?.value || 'email';
      const base = channel === 'email' ? RAILWAY_ROOT : API_ROOT;
      await request(base + '/auth/forgot-password/send-code', { identifier: values.identifier, channel });
      overlay.remove();
      openDialog('تأیید کد بازیابی', 'کد ارسال‌شده را وارد کن و رمز جدیدت را تعیین کن.', [
        { name: 'code', label: 'کد شش‌رقمی', placeholder: '123456', inputmode: 'numeric', maxlength: 6 },
        { name: 'newPassword', label: 'رمز عبور جدید', type: 'password', placeholder: 'حداقل ۶ کاراکتر' }
      ], async (values2, status2, submit2, overlay2) => {
        const verified = await request(base + '/auth/forgot-password/verify-code', {
          identifier: values.identifier, channel, code: values2.code
        });
        const data = await request(base + '/auth/forgot-password/reset', {
          identifier: values.identifier, channel, resetToken: verified.resetToken, newPassword: values2.newPassword
        });
        overlay2.remove();
        finish(data);
      });
    });
    const selectLabel = document.createElement('label');
    selectLabel.style.cssText = 'display:grid;gap:7px;font-size:13px';
    const caption = document.createElement('span');
    caption.textContent = 'روش دریافت کد';
    const select = document.createElement('select');
    select.dataset.channel = '1';
    select.style.cssText = 'padding:12px;border-radius:12px;background:var(--bg-main);color:var(--text-primary);border:1px solid var(--border-strong);font:inherit';
    select.innerHTML = '<option value="email">ایمیل</option><option value="telegram">تلگرام (حساب متصل)</option>';
    selectLabel.append(caption, select);
    dialog.form.insertBefore(selectLabel, dialog.form.firstChild);
  });

  // Backend has no Google/GitHub OAuth endpoints. Keep only the working OTP option.
  loginPanel.querySelectorAll('.quick-btn').forEach((button, index) => {
    if (index > 0) button.hidden = true;
  });
})();
