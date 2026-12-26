(() => {
  'use strict';
  const API_ROOT = typeof API_BASE_URL !== 'undefined' ? API_BASE_URL : 'https://madar-jmy5.onrender.com/api';
  const RAILWAY_ROOT = typeof AUTH_API_BASE_URL !== 'undefined' ? AUTH_API_BASE_URL : 'https://madar-railway-production-04ec2fc5.up.railway.app/api';
  const $ = (id) => document.getElementById(id);
  const loginPanel = $('panel-login');
  const registerPanel = $('panel-register');
  const wrapper = document.querySelector('.center-login-wrap');
  const loginForm = $('loginForm');
  const registerForm = $('registerForm');
  const remember = () => $('remember-me')?.checked !== false;
  const PREFS_KEY = 'codex_workspace_prefs_v1';
  let activeFlow = null;

  function readPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch (_) { return {}; }
  }
  function applyMode(mode, persist = false) {
    const light = String(mode || '').toLowerCase() === 'light';
    const root = document.documentElement;
    root.classList.toggle('light', light);
    root.classList.toggle('dark', !light);
    const button = $('codexThemeBtn'), label = $('codexThemeLabel');
    if (button) button.setAttribute('aria-pressed', light ? 'true' : 'false');
    if (label) label.textContent = light ? 'حالت تیره' : 'حالت روشن';
    if (persist) {
      try { const p = readPrefs(); p.colorMode = light ? 'Light' : 'Dark'; localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (_) {}
    }
  }
  applyMode(readPrefs().colorMode || 'Dark');
  $('codexThemeBtn')?.addEventListener('click', () => applyMode(document.documentElement.classList.contains('light') ? 'Dark' : 'Light', true));

  function animateSwap(show) {
    [loginPanel, registerPanel].forEach(p => { if (p) p.hidden = true; });
    if (activeFlow?.root) activeFlow.root.remove();
    activeFlow = null;
    show.hidden = false;
    show.classList.remove('panel-enter');
    void show.offsetWidth;
    show.classList.add('panel-enter');
  }
  $('toRegister')?.addEventListener('click', () => { animateSwap(registerPanel); $('reg-name')?.focus(); });
  $('toLogin')?.addEventListener('click', () => { animateSwap(loginPanel); $('login-user')?.focus(); });
  if (location.hash === '#register') animateSwap(registerPanel);

  document.querySelectorAll('.eye-btn').forEach(button => button.addEventListener('click', () => {
    const input = $(button.dataset.toggle); if (!input) return;
    const show = input.type === 'password'; input.type = show ? 'text' : 'password';
    button.setAttribute('aria-pressed', show ? 'true' : 'false');
  }));

  const setStatus = (form, message, error = false) => {
    let node = form.querySelector('[data-auth-status]');
    if (!node) {
      node = document.createElement('div'); node.dataset.authStatus = '1';
      node.setAttribute('role','status'); node.setAttribute('aria-live','polite');
      node.style.cssText = 'margin-top:10px;padding:9px 12px;border-radius:10px;font-size:12px;line-height:1.8;text-align:center';
      form.append(node);
    }
    node.textContent = message;
    node.style.display = 'block';
    node.style.background = error ? 'rgba(220,70,70,.12)' : 'rgba(36,168,121,.12)';
    node.style.color = error ? '#d96b6b' : '#24a879';
  };
  async function request(url, payload) {
    const response = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload), cache:'no-store' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) throw new Error(data.message || 'درخواست انجام نشد. دوباره تلاش کن.');
    return data;
  }
  function finish(data) {
    if (!data?.token) throw new Error('توکن ورود از سرور دریافت نشد.');
    Auth.save(data.token, remember());
    try { if (data.user) localStorage.setItem('replik_user', JSON.stringify(data.user)); } catch (_) {}
    location.href = '/Madar-F/ai/codex_workspace_settings%20(2).html';
  }
  const icons = {
    email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.7 4.3 18.5 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.6.6-1.2.6l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.6 1.1 12c-1.1-.3-1.1-1 .2-1.5L20.2 3.2c.9-.3 1.7.2 1.5 1.1Z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>'
  };
  function make(tag, cls, text) {
    const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=text; return n;
  }
  function mountFlow({title,description,initialStep='identity',identifier='',channel='email',sendCode,verifyCode,backTo,codeTitle='کد تأیید را وارد کن',codeDescription}) {
    if (activeFlow?.root) activeFlow.root.remove();
    loginPanel.hidden = true; registerPanel.hidden = true;
    const root=make('section','inline-auth-flow panel-enter'); root.setAttribute('aria-live','polite');
    const head=make('header','inline-auth-head');
    const icon=make('div','inline-auth-icon'); icon.innerHTML=icons.email;
    const h=make('h1','inline-auth-title',title);
    const p=make('p','inline-auth-desc',description);
    head.append(icon,h,p);
    const status=make('div','inline-auth-status'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
    const actions=make('div','inline-auth-actions');
    const submit=make('button','cyan-submit','دریافت کد');
    submit.type='button';
    const back=make('button','inline-auth-back','بازگشت'); back.type='button';
    actions.append(back,submit);
    root.append(head);
    wrapper.append(root);
    let current='identity', fieldInput=null, boxes=[];
    const state={identifier,channel};
    function clearStatus(){status.textContent='';status.classList.remove('success');}
    function showIdentity() {
      current='identity'; clearStatus(); root.querySelector('.inline-auth-content')?.remove();
      const content=make('div','inline-auth-content');
      const channels=make('div','inline-auth-channel');
      [['email','ایمیل'],['telegram','تلگرام']].forEach(([value,label])=>{
        const b=make('button',value===state.channel?'active':'',label); b.type='button'; b.innerHTML=icons[value]+'<span>'+label+'</span>';
        b.addEventListener('click',()=>{state.channel=value; channels.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b)); fieldIcon.innerHTML=icons[value]; fieldInput.placeholder=value==='email'?'name@example.com':'@username یا شماره متصل'; fieldInput.type=value==='email'?'email':'text';});
        channels.append(b);
      });
      const field=make('label','inline-auth-field'); const fieldIcon=make('span',''); fieldIcon.innerHTML=icons[state.channel];
      fieldInput=document.createElement('input'); fieldInput.type=state.channel==='email'?'email':'text'; fieldInput.autocomplete='email'; fieldInput.placeholder=state.channel==='email'?'name@example.com':'@username یا شماره متصل'; fieldInput.value=state.identifier; fieldInput.required=true;
      field.append(fieldIcon,fieldInput);
      content.append(channels,field); root.append(content);
      h.textContent=title; p.textContent=description; icon.innerHTML=icons[state.channel];
      submit.textContent='دریافت کد'; back.textContent='بازگشت';
      submit.onclick=async()=>{
        state.identifier=fieldInput.value.trim();
        if(!state.identifier){status.textContent=state.channel==='email'?'ایمیلت را وارد کن.':'شناسه تلگرام متصل به حساب را وارد کن.';return;}
        await run(sendCode,'در حال ارسال کد…',()=>showCode());
      };
      back.onclick=()=>{root.remove();activeFlow=null;backTo();};
    }
    function showCode() {
      current='code'; clearStatus(); root.querySelector('.inline-auth-content')?.remove();
      const content=make('div','inline-auth-content');
      p.textContent=codeDescription || ('کد شش‌رقمی برای '+state.identifier+' ارسال شد.');
      h.textContent=codeTitle; icon.innerHTML=icons.phone;
      const code=make('div','inline-auth-code');
      boxes=[];
      for(let i=0;i<6;i++){
        const box=document.createElement('input'); box.type='text'; box.inputMode='numeric'; box.maxLength=1; box.autocomplete=i===0?'one-time-code':'off'; box.setAttribute('aria-label','رقم '+(i+1)+' کد');
        box.addEventListener('input',()=>{box.value=box.value.replace(/\D/g,'').slice(-1); if(box.value&&boxes[i+1])boxes[i+1].focus();});
        box.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!box.value&&boxes[i-1])boxes[i-1].focus(); if(e.key==='ArrowLeft'&&boxes[i-1])boxes[i-1].focus(); if(e.key==='ArrowRight'&&boxes[i+1])boxes[i+1].focus();});
        box.addEventListener('paste',e=>{const val=(e.clipboardData||window.clipboardData).getData('text').replace(/\D/g,'').slice(0,6);if(val){e.preventDefault();val.split('').forEach((v,j)=>{if(boxes[j])boxes[j].value=v;});boxes[Math.min(val.length,5)]?.focus();}});
        boxes.push(box); code.append(box);
      }
      content.append(code);
      if (verifyCode.needsPassword) {
        const pw=make('label','inline-auth-field'); pw.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/></svg>';
        const pass=document.createElement('input'); pass.type='password'; pass.placeholder='رمز عبور جدید'; pass.autocomplete='new-password'; pw.append(pass); content.append(pw); state.newPasswordInput=pass;
      }
      root.append(content); submit.textContent='تأیید و ورود'; back.textContent='تغییر ایمیل / تلگرام';
      submit.onclick=async()=>{state.code=boxes.map(x=>x.value).join(''); if(state.code.length!==6){status.textContent='کد شش‌رقمی را کامل وارد کن.';return;} if(verifyCode.needsPassword&&state.newPasswordInput.value.length<6){status.textContent='رمز جدید باید حداقل ۶ کاراکتر باشد.';return;} await run(verifyCode,'در حال تأیید…',()=>{});};
      back.onclick=showIdentity; boxes[0]?.focus();
    }
    async function run(action,label,success) {
      clearStatus(); submit.disabled=true; submit.textContent=label;
      try { const result=await action(state); if(result?.token){root.remove();activeFlow=null;finish(result);} else {status.textContent='کد ارسال شد.';status.classList.add('success');success();} }
      catch(e){status.textContent=e.message||'خطایی رخ داد.';}
      finally {submit.disabled=false; if(root.isConnected)submit.textContent=current==='identity'?'دریافت کد':'تأیید و ورود';}
    }
    root.append(status,actions);
    activeFlow={root,state};
    if(initialStep==='code')showCode(); else showIdentity();
    return state;
  }

  loginForm.addEventListener('submit',async e=>{
    e.preventDefault(); const user=$('login-user').value.trim(),pass=$('login-pass').value;
    if(!user||!pass)return setStatus(loginForm,'ایمیل/نام کاربری و رمز عبور را وارد کن.',true);
    const button=loginForm.querySelector('.cyan-submit'); button.disabled=true;button.textContent='در حال ورود…';
    try{finish(await request(API_ROOT+'/auth/login',{type:'id',user,pass,remember:remember()}));}
    catch(error){setStatus(loginForm,error.message,true);}
    finally{button.disabled=false;button.textContent='ورود به حساب';}
  });

  registerForm.addEventListener('submit',async e=>{
    e.preventDefault();const name=$('reg-name').value.trim(),email=$('reg-email').value.trim().toLowerCase(),pass=$('reg-pass').value;
    if(name.length<2||!email||pass.length<6)return setStatus(registerForm,'نام، ایمیل معتبر و رمز حداقل ۶ کاراکتری را وارد کن.',true);
    const button=registerForm.querySelector('.cyan-submit');button.disabled=true;button.textContent='در حال ارسال کد…';
    try{
      await request(RAILWAY_ROOT+'/auth/register/send-code',{name,email,pass,channel:'email'});
      mountFlow({title:'تأیید ایمیل',description:'کد تأیید برای ایمیل ثبت‌نام ارسال شد.',identifier:email,initialStep:'code',codeTitle:'کد ثبت‌نام را وارد کن',codeDescription:'کد شش‌رقمی ارسال‌شده به '+email+' را وارد کن.',backTo:()=>animateSwap(registerPanel),
        sendCode:async()=>({}),verifyCode:async s=>{const data=await request(RAILWAY_ROOT+'/auth/register/verify',{email,code:s.code});return data;}});
    }catch(error){setStatus(registerForm,error.message,true);}
    finally{button.disabled=false;button.textContent='ثبت‌نام رایگان';}
  });

  loginPanel.querySelector('.quick-btn')?.addEventListener('click',()=>{
    mountFlow({title:'ورود با کد یک‌بارمصرف',description:'روش دریافت کد ورود را انتخاب کن و ایمیل یا شناسه تلگرام متصل به حسابت را وارد کن.',backTo:()=>animateSwap(loginPanel),
      sendCode:async s=>{const base=s.channel==='email'?RAILWAY_ROOT:API_ROOT;await request(base+'/auth/login/send-code',{identifier:s.identifier,channel:s.channel});return {};},
      verifyCode:async s=>{const base=s.channel==='email'?RAILWAY_ROOT:API_ROOT;return await request(base+'/auth/login/verify-code',{identifier:s.identifier,channel:s.channel,code:s.code,remember:remember()});}});
  });

  loginPanel.querySelector('.forgot-link')?.addEventListener('click',e=>{
    e.preventDefault();
    mountFlow({title:'بازیابی رمز عبور',description:'ایمیل یا شناسه تلگرام متصل را انتخاب کن تا کد بازیابی برایت ارسال شود.',backTo:()=>animateSwap(loginPanel),
      sendCode:async s=>{const base=s.channel==='email'?RAILWAY_ROOT:API_ROOT;await request(base+'/auth/forgot-password/send-code',{identifier:s.identifier,channel:s.channel});return {};},
      verifyCode:Object.assign(async s=>{const base=s.channel==='email'?RAILWAY_ROOT:API_ROOT;const verified=await request(base+'/auth/forgot-password/verify-code',{identifier:s.identifier,channel:s.channel,code:s.code});return await request(base+'/auth/forgot-password/reset',{identifier:s.identifier,channel:s.channel,resetToken:verified.resetToken,newPassword:s.newPasswordInput.value});},{needsPassword:true}),
      codeTitle:'کد بازیابی را وارد کن',codeDescription:'کد ارسال‌شده را وارد و رمز جدیدت را تعیین کن.'});
  });

  // سرویس OAuth در بک‌اند فعال نیست؛ گزینه‌های نمایشیِ غیرقابل‌استفاده نمایش داده نشوند.
  loginPanel.querySelectorAll('.quick-btn').forEach((button,index)=>{if(index>0)button.hidden=true;});
})();