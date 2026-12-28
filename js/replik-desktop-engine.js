/* REPLIK desktop engine bridge: browser UI -> Render relay. */
(() => {
  'use strict';
  const API_BASE='https://api-i81g.onrender.com';
  const TOKEN_KEY='replik.desktop.session.v1';
  const EXPIRY_KEY='replik.desktop.session.expiry.v1';
  const state={token:'',expiresAt:0,health:null,healthError:'',status:null,statusError:'',messages:[],busy:false,lastLog:null,poller:null};
  const native=window.REPLIKNative||null;

  function clearSession(){
    try{sessionStorage.removeItem(TOKEN_KEY);sessionStorage.removeItem(EXPIRY_KEY);}catch(_){}
    state.token='';state.expiresAt=0;state.status=null;state.statusError='';
  }
  function restoreSession(){
    if(native){clearSession();return;}
    try{
      const token=sessionStorage.getItem(TOKEN_KEY)||'';
      const expiry=Number(sessionStorage.getItem(EXPIRY_KEY)||0);
      if(token&&Number.isFinite(expiry)&&expiry>Date.now()){state.token=token;state.expiresAt=expiry;}
      else clearSession();
    }catch(_){clearSession();}
  }
  function normalizeDigits(value){
    return String(value||'')
      .replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776))
      .replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
      .replace(/[^0-9]/g,'').slice(0,6);
  }
  async function request(path,options){
    const o=options||{},method=o.method||'GET',auth=o.auth!==false;
    const headers={Accept:'application/json'};
    if(auth){if(!state.token)throw new Error('ابتدا موتور دسکتاپ را جفت‌سازی کن.');headers.Authorization='Bearer '+state.token;}
    if(o.body!==undefined)headers['Content-Type']='application/json';
    let response;
    try{
      response=await fetch(API_BASE+path,{method,headers,body:o.body===undefined?undefined:JSON.stringify(o.body),cache:'no-store',credentials:'omit',redirect:'error'});
    }catch(_){throw new Error('ارتباط با سرویس Render برقرار نشد. اتصال اینترنت یا وضعیت سرویس را بررسی کن.');}
    const data=await response.json().catch(()=>({}));
    if(response.status===401&&auth){clearSession();renderPanel();throw new Error('نشست اتصال منقضی شده است؛ موتور را دوباره جفت‌سازی کن.');}
    if(!response.ok){
      const message=typeof data.error==='string'?data.error:typeof data.message==='string'?data.message:'درخواست ناموفق بود ('+response.status+')';
      throw new Error(message.slice(0,260));
    }
    return data;
  }
  function statusLabel(){
    if(!state.health||state.health.ok!==true)return state.healthError?'Render در دسترس نیست':'در حال بررسی Render…';
    if(!state.token)return 'موتور هنوز جفت‌سازی نشده';
    const connected=state.status&&(state.status.connected===true||state.status.agentConnected===true);
    const ready=state.status&&(state.status.ready===true||state.status.agentReady===true);
    if(connected&&ready)return 'موتور متصل و آماده است';
    if(connected)return 'موتور متصل است؛ در حال آماده‌سازی';
    if(state.statusError)return 'بررسی وضعیت موتور ناموفق بود';
    return 'کد ثبت شد؛ موتور محلی متصل نیست';
  }
  function ensureStatusPanel(){
    const root=document.querySelector('.orbit-rtl');
    if(!root)return null;
    let panel=root.querySelector('#replikDesktopEngineStatus');
    if(!panel){
      panel=document.createElement('section');
      panel.id='replikDesktopEngineStatus';
      panel.className='replik-engine-status';
      panel.innerHTML=
        '<div class="replik-engine-status-top"><div><strong>موتور دسکتاپ REPLIK</strong><div class="replik-engine-status-sub">اتصال امن به سرویس Render</div></div><span class="replik-engine-status-chip" id="replikDesktopEngineChip">در حال بررسی…</span></div>'+
        '<div class="replik-engine-status-bottom"><span id="replikDesktopEngineMeta">وضعیت Gemini در حال بررسی است.</span><div class="replik-engine-status-actions"><button type="button" id="replikDesktopPairBtn">اتصال موتور</button><button type="button" id="replikDesktopDisconnectBtn" hidden>قطع نشست</button></div></div>';
      const header=root.querySelector('.orbit-header');
      if(header)header.insertAdjacentElement('afterend',panel);else root.insertBefore(panel,root.firstChild);
      panel.querySelector('#replikDesktopPairBtn').addEventListener('click',()=>{if(state.token)void refreshStatus();else openPairDialog();});
      panel.querySelector('#replikDesktopDisconnectBtn').addEventListener('click',disconnect);
    }
    return panel;
  }
  function renderPanel(){
    const panel=document.querySelector('#replikDesktopEngineStatus');
    if(!panel)return;
    const chip=panel.querySelector('#replikDesktopEngineChip');
    const meta=panel.querySelector('#replikDesktopEngineMeta');
    const button=panel.querySelector('#replikDesktopPairBtn');
    const disconnectButton=panel.querySelector('#replikDesktopDisconnectBtn');
    if(chip){
      chip.textContent=statusLabel();
      chip.classList.toggle('is-ready',!!(state.status&&(state.status.ready===true||state.status.agentReady===true)));
      chip.classList.toggle('is-error',!!state.healthError||!!state.statusError);
    }
    if(meta){
      const configured=state.health&&state.health.configured&&state.health.configured.gemini===true;
      meta.textContent=configured?'کلید Gemini در Render پیکربندی شده؛ اعتبار واقعی آن با اولین درخواست احراز‌شده بررسی می‌شود.':'وضعیت کلید Gemini از سرویس دریافت نشد.';
    }
    if(button)button.textContent=state.token?'بازخوانی وضعیت':'اتصال موتور';
    if(disconnectButton)disconnectButton.hidden=!state.token;
  }
  function renderChatLog(){
    const log=document.getElementById('orbitChatLog');
    if(!log)return;
    log.replaceChildren();
    if(!state.messages.length){
      const empty=document.createElement('div');empty.className='empty-muted';empty.style.padding='6px 2px';
      empty.textContent=state.token?'اتصال برقرار شد. پیام خود را برای Gemini بنویس.':'برای شروع گفت‌وگو، ابتدا موتور دسکتاپ را جفت‌سازی کن.';
      log.appendChild(empty);return;
    }
    state.messages.forEach(message=>{
      const row=document.createElement('div');row.className='replik-engine-message';
      const label=document.createElement('span');label.className='replik-engine-message-label';
      label.textContent=message.role==='user'?'شما':'REPLIK · Gemini';
      const body=document.createElement('span');body.className='replik-engine-message-body';body.textContent=message.content;
      row.append(label,body);log.appendChild(row);
    });
    log.scrollTop=log.scrollHeight;
  }
  function ensureOrbitUi(){
    ensureStatusPanel();
    const log=document.getElementById('orbitChatLog');
    if(log&&log!==state.lastLog){state.lastLog=log;renderChatLog();}
    renderPanel();
  }
  function openPairDialog(){
    if(native){void native.requestPairingCode().catch(err=>{state.statusError=err.message||'کد جفت‌سازی دریافت نشد';renderPanel();});}
    let dialog=document.getElementById('replikDesktopPairDialog');
    if(!dialog){
      dialog=document.createElement('div');dialog.id='replikDesktopPairDialog';dialog.className='replik-engine-dialog';dialog.hidden=true;
      dialog.innerHTML=
        '<div class="replik-engine-dialog-card" role="dialog" aria-modal="true" aria-labelledby="replikPairTitle">'+
          '<div class="replik-engine-dialog-head"><div><strong id="replikPairTitle">اتصال موتور دسکتاپ</strong><p>کد شش‌رقمی را از موتور محلی ویندوز دریافت کن.</p></div><button type="button" class="replik-engine-dialog-close" aria-label="بستن">×</button></div>'+
          '<div class="replik-engine-instructions">'+(native?'<p>۱. دکمه Orbit بالای صفحه را روشن کن.</p><p>۲. موتور محلی به سرویس Render وصل می‌شود و کد موقت را در بخش ORBIT نشان می‌دهد.</p><p>۳. کد شش‌رقمی را اینجا وارد کن.</p>':'<p>۱. موتور محلی دسکتاپ را روی همان رایانه اجرا کن.</p><pre>npm ci\nCopy-Item .env.example .env\nnpm start</pre><p>۲. مقدار <code>AGENT_SHARED_TOKEN</code> فقط باید در محیط محلی باشد؛ آن را در مرورگر یا چت وارد نکن.</p><p>۳. کد شش‌رقمی چاپ‌شده را اینجا وارد کن.</p>')+'</div>'+
          '<form id="replikDesktopPairForm"><label for="replikDesktopPairCode">کد جفت‌سازی</label><input id="replikDesktopPairCode" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="۱۲۳۴۵۶" required/><div class="replik-engine-dialog-error" id="replikDesktopPairError" role="alert"></div><div class="replik-engine-dialog-actions"><button type="button" class="replik-engine-secondary" id="replikDesktopPairCancel">انصراف</button><button type="submit" class="replik-engine-primary" id="replikDesktopPairSubmit">اتصال امن</button></div></form>'+
          '<p class="replik-engine-security-note">کلید اصلی Gemini در Render می‌ماند. این صفحه فقط نشست کوتاه‌مدت جفت‌سازی را در session مرورگر نگه می‌دارد.</p></div>';
      document.body.appendChild(dialog);
      const close=()=>{dialog.hidden=true;};
      dialog.querySelector('.replik-engine-dialog-close').addEventListener('click',close);
      dialog.querySelector('#replikDesktopPairCancel').addEventListener('click',close);
      dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
      dialog.querySelector('#replikDesktopPairCode').addEventListener('input',event=>{event.target.value=normalizeDigits(event.target.value);});
      dialog.querySelector('#replikDesktopPairForm').addEventListener('submit',async event=>{
        event.preventDefault();
        const input=dialog.querySelector('#replikDesktopPairCode'),error=dialog.querySelector('#replikDesktopPairError'),submit=dialog.querySelector('#replikDesktopPairSubmit');
        const code=normalizeDigits(input.value);input.value=code;error.textContent='';
        if(!/^[0-9]{6}$/.test(code)){error.textContent='کد باید دقیقاً شش رقم باشد.';return;}
        submit.disabled=true;submit.textContent='در حال اتصال…';
        try{
          if(native){
            await native.pair(code);
            state.token='native-session';state.expiresAt=Date.now()+30*60*1000;
          }else{
            const data=await request('/api/pair',{method:'POST',auth:false,body:{code}});
            const expiresIn=Number(data.expiresIn);
            if(typeof data.token!=='string'||!data.token||!Number.isFinite(expiresIn)||expiresIn<=0)throw new Error('پاسخ جفت‌سازی از سرور معتبر نیست.');
            state.token=data.token;state.expiresAt=Date.now()+expiresIn*1000;
            sessionStorage.setItem(TOKEN_KEY,state.token);sessionStorage.setItem(EXPIRY_KEY,String(state.expiresAt));
          }
          state.messages=[];dialog.hidden=true;await refreshStatus();renderChatLog();
        }catch(err){error.textContent=err&&err.message?err.message:'اتصال ناموفق بود.';}
        finally{submit.disabled=false;submit.textContent='اتصال امن';}
      });
      dialog.addEventListener('keydown',event=>{if(event.key==='Escape')close();});
    }
    dialog.hidden=false;
    const input=dialog.querySelector('#replikDesktopPairCode');
    if(input){input.value='';setTimeout(()=>input.focus(),0);}
  }
  async function refreshStatus(){
    if(native){
      try{state.health=await request('/health',{auth:false});state.healthError='';}
      catch(err){state.healthError=err.message||'Render نامشخص است';}
      try{
        const snapshot=await native.getOrbitStatus();
        const engine=snapshot.engine||null;
        state.status={connected:!!engine?.backend,ready:!!engine?.paired,agentConnected:!!engine?.backend,agentReady:!!engine?.paired};
        state.statusError=snapshot.error||'';
        state.token=engine?.paired?'native-session':'';
        state.expiresAt=state.token?Date.now()+30*60*1000:0;
        if(snapshot.running&&!state.poller)state.poller=setInterval(refreshStatus,20000);
        if(!snapshot.running&&state.poller){clearInterval(state.poller);state.poller=null;}
        renderPanel();
        return snapshot;
      }catch(err){
        state.status=null;state.statusError=err.message||'وضعیت موتور دریافت نشد';state.token='';
        renderPanel();throw err;
      }
    }
    if(state.expiresAt&&state.expiresAt<=Date.now())clearSession();
    try{state.health=await request('/health',{auth:false});state.healthError='';}
    catch(err){state.healthError=err.message||'Render نامشخص است';}
    if(state.token){
      try{state.status=await request('/api/status');state.statusError='';}
      catch(err){state.status=null;state.statusError=err.message||'وضعیت موتور دریافت نشد';}
    }else{state.status=null;state.statusError='';}
    if(state.token&&!state.poller)state.poller=setInterval(refreshStatus,20000);
    if(!state.token&&state.poller){clearInterval(state.poller);state.poller=null;}
    renderPanel();
  }
  async function sendChat(text){
    const clean=String(text||'').trim();
    if(!clean||state.busy)return;
    if(native){
      const snapshot=await native.getOrbitStatus();
      if(!snapshot.running||!snapshot.engine?.paired){openPairDialog();return;}
      state.messages.push({role:'user',content:clean});
      if(state.messages.length>40)state.messages.splice(0,state.messages.length-40);
      state.busy=true;renderChatLog();
      const sendButton=document.getElementById('orbitChatSendBtn');
      if(sendButton){sendButton.disabled=true;sendButton.textContent='در حال پاسخ…';}
      try{
        const data=await native.sendChat(clean);
        const reply=typeof data?.reply==='string'?data.reply:typeof data?.message==='string'?data.message:'';
        if(!reply.trim())throw new Error('سرور پاسخ متنی معتبری برنگرداند.');
        state.messages.push({role:'assistant',content:reply});
        return data;
      }catch(err){state.messages.push({role:'assistant',content:'خطا: '+(err&&err.message?err.message:'درخواست ناموفق بود.')});throw err;}
      finally{
        state.busy=false;renderChatLog();
        const button=document.getElementById('orbitChatSendBtn');
        if(button){button.disabled=false;button.textContent='ارسال';}
        renderPanel();
      }
    }
    if(!state.token){openPairDialog();return;}
    state.messages.push({role:'user',content:clean});
    if(state.messages.length>40)state.messages.splice(0,state.messages.length-40);
    state.busy=true;renderChatLog();
    const sendButton=document.getElementById('orbitChatSendBtn');
    if(sendButton){sendButton.disabled=true;sendButton.textContent='در حال پاسخ…';}
    try{
      const data=await request('/api/chat',{method:'POST',body:{messages:state.messages.map(item=>({role:item.role,content:item.content}))}});
      const message=data.message;
      const reply=typeof message==='string'?message:message&&typeof message.content==='string'?message.content:typeof data.reply==='string'?data.reply:'';
      if(!reply.trim())throw new Error('سرور پاسخ متنی معتبری برنگرداند.');
      state.messages.push({role:'assistant',content:reply});
      return data;
    }catch(err){state.messages.push({role:'assistant',content:'خطا: '+(err&&err.message?err.message:'درخواست ناموفق بود.')});throw err;}
    finally{
      state.busy=false;renderChatLog();
      const button=document.getElementById('orbitChatSendBtn');
      if(button){button.disabled=false;button.textContent='ارسال';}
      renderPanel();
    }
  }
  function disconnect(){
    if(native){void native.stopOrbit().then(()=>{clearSession();state.messages=[];renderChatLog();return refreshStatus();}).catch(err=>{state.statusError=err.message||'قطع موتور ناموفق بود';renderPanel();});return;}
    clearSession();state.messages=[];renderChatLog();renderPanel();
  }
  function injectStyles(){
    if(document.getElementById('replikDesktopEngineStyles'))return;
    const style=document.createElement('style');style.id='replikDesktopEngineStyles';
    style.textContent=
      '.replik-engine-status{margin:12px 0;padding:13px 14px;border:1px solid var(--border-strong);border-radius:13px;background:var(--bg-surface);display:flex;flex-direction:column;gap:10px}'+
      '.replik-engine-status-top,.replik-engine-status-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}'+
      '.replik-engine-status-top strong{font-size:13px;color:var(--text-primary)}'+
      '.replik-engine-status-sub,.replik-engine-status-bottom>span{font-size:11px;color:var(--text-muted);line-height:1.7}'+
      '.replik-engine-status-chip{font-size:11px;padding:4px 9px;border-radius:999px;background:rgba(217,119,87,.12);color:var(--accent-blue)}'+
      '.replik-engine-status-chip.is-ready{background:rgba(16,185,129,.13);color:#10b981}'+
      '.replik-engine-status-chip.is-error{background:rgba(239,68,68,.12);color:#ef4444}'+
      '.replik-engine-status-actions{display:flex;gap:7px;flex-wrap:wrap}'+
      '.replik-engine-status-actions button{border:1px solid var(--border-strong);border-radius:8px;padding:6px 10px;font-size:11px;background:var(--bg-project-bar);color:var(--text-primary)}'+
      '.replik-engine-status-actions button:hover{border-color:var(--accent-blue)}'+
      '.replik-engine-status-actions button[hidden]{display:none!important}'+
      '.replik-engine-message{display:flex;flex-direction:column;gap:3px;padding:8px 0;border-bottom:1px solid var(--border-subtle)}'+
      '.replik-engine-message-label{font-size:11px;color:var(--text-muted)}'+
      '.replik-engine-message-body{font-size:13px;color:var(--text-primary);white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8}'+
      '.replik-engine-dialog{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.62);backdrop-filter:blur(5px)}'+
      '.replik-engine-dialog[hidden]{display:none!important}'+
      '.replik-engine-dialog-card{width:min(470px,100%);max-height:min(90vh,760px);overflow:auto;padding:20px;border:1px solid var(--border-strong);border-radius:16px;background:var(--bg-main);color:var(--text-primary);box-shadow:0 24px 70px rgba(0,0,0,.35)}'+
      '.replik-engine-dialog-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}'+
      '.replik-engine-dialog-head strong{font-size:16px}'+
      '.replik-engine-dialog-head p,.replik-engine-instructions p,.replik-engine-security-note{font-size:12px;line-height:1.8;color:var(--text-muted)}'+
      '.replik-engine-dialog-close{font-size:22px;color:var(--text-muted);padding:0 5px}'+
      '.replik-engine-instructions{margin:12px 0;padding:11px 13px;border-radius:10px;background:var(--bg-surface)}'+
      '.replik-engine-instructions pre{direction:ltr;text-align:left;white-space:pre-wrap;padding:9px;border-radius:8px;background:var(--ai-box-deep);font:11px/1.7 var(--font-mono);color:var(--text-primary)}'+
      '.replik-engine-instructions code{font-family:var(--font-mono);direction:ltr;unicode-bidi:isolate}'+
      '.replik-engine-dialog-card label{display:block;margin:10px 0 6px;font-size:12px}'+
      '.replik-engine-dialog-card input{width:100%;padding:11px 12px;border:1px solid var(--border-strong);border-radius:9px;background:var(--bg-surface);color:var(--text-primary);font:16px var(--font-mono);letter-spacing:.2em;text-align:center;outline:none}'+
      '.replik-engine-dialog-card input:focus{border-color:var(--accent-blue)}'+
      '.replik-engine-dialog-error{min-height:20px;margin-top:7px;color:#ef4444;font-size:11px}'+
      '.replik-engine-dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}'+
      '.replik-engine-dialog-actions button{padding:8px 13px;border-radius:9px;font-size:12px}'+
      '.replik-engine-secondary{border:1px solid var(--border-strong);color:var(--text-primary)}'+
      '.replik-engine-primary{background:var(--accent-blue);color:#fff}'+
      '.replik-engine-primary:disabled{opacity:.55;cursor:wait}'+
      '.replik-engine-security-note{margin:12px 0 0}';
    document.head.appendChild(style);
  }
  function start(){
    restoreSession();injectStyles();
    if(native?.onOrbitEvent){native.onOrbitEvent(event=>{if(event?.name==='PAIRING_REQUIRED'){const input=document.getElementById('replikDesktopPairCode');if(input&&event.data?.pairingCode)input.value=normalizeDigits(event.data.pairingCode);void refreshStatus();}else if(event?.name==='SESSION_CREATED'||event?.name==='SESSION_EXPIRED'||event?.name==='BACKEND_CONNECTED'||event?.name==='BACKEND_DISCONNECTED'){void refreshStatus();}});}
    let queued=false;
    const observer=new MutationObserver(()=>{
      if(queued)return;queued=true;
      requestAnimationFrame(()=>{queued=false;ensureOrbitUi();});
    });
    observer.observe(document.body,{childList:true,subtree:true});
    ensureOrbitUi();void refreshStatus();
  }
  window.REPLIKDesktop=Object.freeze(native?{...native,openPairDialog,sendChat,sendEngineChat:native.sendChat,refreshStatus,disconnect}:{openPairDialog,sendChat,refreshStatus,disconnect});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();