
    (function () {
      const state = {
        activeNav: 'chat',
        approval: 'Ask for approval',
        model: 'replik',
        modelId: 'replik-0.1-nexus',
        modelLabel: 'REPLIK 0.1 Nexus',
        effort: 'Unified AI',
        micListening: false,
        skydiveActive: false,
        skydiveTier: 'Default',
        skydiveMic: true,
        attachments: [],
        recents: [],
        messages: [],
        settingsTab: 'general',
        settings: {
          colorMode: 'Dark',
          theme: 'Midnight',
          language: 'Persian',
          soundEffects: true,
          voiceReplies: true,
          autoUpdate: true,
          skydiveVision: true,
          setupScript: '',
          autoCleanWorktrees: true,
          streamResponses: true,
          sandboxNetwork: false,
          shellConfirm: true,
          connectors: { codexSecurity: false, github: false, linear: false, drive: false, mcp: false }
        }
      };

      const modelCatalog = {
        replik: { id: 'replik-0.1-nexus', label: 'REPLIK 0.1 Nexus', provider: 'Unified AI' },
        gemini: { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', provider: 'Google' },
        groq: { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', provider: 'Groq' },
        openrouter: { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'Nemotron 3 Ultra', provider: 'OpenRouter' },
        cloudflare: { id: '@cf/zai-org/glm-4.7-flash', label: 'GLM 4.7 Flash', provider: 'Cloudflare' },
        huggingface: { id: 'meta-llama/Llama-3.3-70B-Instruct', label: 'Llama 3.3 70B', provider: 'Hugging Face' },
        coarena: { id: 'gemini-3-8-flash', label: 'Gemini 3.8 Flash', provider: 'CoArena' },
        custom: { id: 'local-model', label: '9Router · مدل تجمیعی', provider: '9Router Proxy' },
      };
      const modelProviderCatalog = [
        { id: 'gemini', label: 'Google Gemini' },
        { id: 'groq', label: 'Groq' },
        { id: 'openrouter', label: 'OpenRouter' },
        { id: 'cloudflare', label: 'Cloudflare Workers AI' },
        { id: 'huggingface', label: 'Hugging Face' },
        { id: 'coarena', label: 'Coarena' },
        { id: 'custom', label: '9Router Proxy' }
      ];
      const el = (id) => document.getElementById(id);
      function syncModelLabels() {
        const name = state.modelLabel || modelCatalog[state.model]?.label || 'REPLIK 0.1 Nexus';
        const effort = state.effort || modelCatalog[state.model]?.provider || 'Unified AI';
        ['modelName', 'activeModelName'].forEach(id => { const node = el(id); if (node) node.textContent = name; });
        ['modelEffort', 'activeModelEffort'].forEach(id => { const node = el(id); if (node) node.textContent = effort; });
      }
      syncModelLabels();
      const sidebar = el('sidebar');
      const mainArea = el('mainArea');
      const emptyHero = el('emptyHero');
      const chatThread = el('chatThread');
      const chatScrollContainer = chatThread?.closest('.center-stage') || chatThread?.parentElement;
      function scrollChatToBottom() {
        if (!chatScrollContainer) return;
        chatScrollContainer.scrollTo({ top: chatScrollContainer.scrollHeight, behavior: 'smooth' });
      }
      const subviewPanel = el('subviewPanel');
      const composerDock = el('composerDock');
      const composerInput = el('composerInput');
      const composerChips = el('composerChips');
      const fileAttachInput = el('fileAttachInput');
      const sendIconArrow = el('sendIconArrow');
      const sendBtn = el('sendBtn');
      const voiceCallBtn = el('voiceCallBtn');
      function syncComposerPrimaryAction() {
        if (!sendBtn || !sendIconArrow) return;
        sendBtn.classList.add('is-send');
        sendBtn.setAttribute('aria-label', 'Send message');
        sendBtn.title = 'Send message';
        if (voiceCallBtn) {
          const active = Boolean(orbitLiveCallActive);
          voiceCallBtn.classList.toggle('voice-active', active);
          voiceCallBtn.classList.toggle('mic-listening', active);
          voiceCallBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
          voiceCallBtn.setAttribute('aria-label', active ? 'End Gemini Live call' : 'Start Gemini Live call');
          voiceCallBtn.title = active ? 'End Gemini Live call' : 'Start Gemini Live call';
        }
      }
      const settingsModal = el('settingsModal');
      const settingsBody = el('settingsBody');
      const settingsModalTitle = el('settingsModalTitle');
      const searchModal = el('searchModal');
      const searchPaletteInput = el('searchPaletteInput');
      const searchResults = el('searchResults');
      const profileDropdown = el('profileDropdown');
      const composerCurtain = el('composerCurtain');
      const curtainTitle = el('curtainTitle');
      const curtainGrid = el('curtainGrid');
      const skydiveHud = el('skydiveHud');
      const skydiveBtn = el('skydiveBtn');
      const skydivePointer = el('skydivePointer');
      let curtainMode = null;
      // Independent browser screen sharing for chat; deliberately isolated from ORBIT and voice-call state.
      let replikScreenShareStream = null;
      let replikScreenShareVideo = null;
      async function stopReplikScreenShare() {
        const stream = replikScreenShareStream;
        replikScreenShareStream = null;
        if (replikScreenShareVideo) {
          try { replikScreenShareVideo.pause(); } catch (_) {}
          replikScreenShareVideo.srcObject = null;
          replikScreenShareVideo.remove();
          replikScreenShareVideo = null;
        }
        if (stream) stream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
        // Keep the live video pump running if the legacy ORBIT stream is still active.
        if (orbitLiveCallActive && orbitLiveSetupReady && orbitScreenStream) startOrbitLiveScreenFrames();
        else stopOrbitLiveScreenFrames();
      }
      async function captureReplikScreenFrame() {
        const video = replikScreenShareVideo;
        if (!replikScreenShareStream || !video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;
        const scale = Math.min(1, 1280 / video.videoWidth, 720 / video.videoHeight);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) return null;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.72);
      }

      let toastTimer = null;
      function showToast(msg) {
        const t = el('toast');
        t.textContent = msg;
        t.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
      }

      function closeCurtain() {
        if (!composerCurtain) return;
        curtainMode = null;
        composerCurtain.classList.remove('open');
        composerCurtain.setAttribute('aria-hidden', 'true');
        ['attachBtn', 'approvalBtn'].forEach((id) => {
          const b = el(id);
          if (b) b.setAttribute('aria-expanded', 'false');
        });
      }

      function openCurtain(mode) {
        if (curtainMode === mode && composerCurtain.classList.contains('open')) {
          closeCurtain();
          return;
        }
        closeAllDropdowns();
        curtainMode = mode;

        if (mode === 'attach') {
          curtainTitle.textContent = 'Add to prompt';
          curtainGrid.innerHTML = `
            <button class="curtain-item" type="button" data-curtain-act="files">
              <span class="curtain-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                <span>Upload file</span>
              </span>
              <span class="popover-item-sub">⌘U</span>
            </button>
            <button class="curtain-item" type="button" data-curtain-act="screen">
              <span class="curtain-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
                <span>Share screen</span>
              </span>
              <span class="popover-item-sub">Live</span>
            </button>
            <button class="curtain-item" type="button" data-curtain-act="image">
              <span class="curtain-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                <span>Attach image</span>
              </span>
              <span class="popover-item-sub">Photo</span>
            </button>
          `;
          el('attachBtn').setAttribute('aria-expanded', 'true');
        } else if (mode === 'approval') {
          curtainTitle.textContent = 'Approval policy';
          curtainGrid.innerHTML = '<div class="empty-muted" style="padding:10px 8px;">موتور اجرای فرمان و sandbox به این صفحه متصل نیست؛ در نتیجه سیاست تأیید قابل اجرا یا ذخیره در بک‌اند نیست.</div>';
          el('approvalBtn').setAttribute('aria-expanded', 'true');
        }

        curtainGrid.querySelectorAll('[data-curtain-act]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const act = btn.getAttribute('data-curtain-act');
            closeCurtain();
            if (act === 'files') fileAttachInput.click();
            else if (act === 'image') el('imageAttachInput').click();
            else if (act === 'screen') {
              if (replikScreenShareStream) {
                void stopReplikScreenShare();
                showToast('اشتراک صفحه متوقف شد.');
                return;
              }
              if (!navigator.mediaDevices?.getDisplayMedia) {
                showToast('اشتراک صفحه به مرورگر سازگار و اتصال امن (HTTPS) نیاز دارد.');
                return;
              }
              // Must be called synchronously from this click to open the browser's native picker.
              let picker;
              try { picker = navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 5, max: 10 } }, audio: false }); }
              catch (error) { showToast(error?.message || 'انتخاب صفحه شروع نشد.'); return; }
              picker.then(async (stream) => {
                const video = document.createElement('video');
                video.autoplay = true;
                video.muted = true;
                video.playsInline = true;
                video.setAttribute('aria-hidden', 'true');
                video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-10px;top:-10px;';
                document.body.appendChild(video);
                replikScreenShareStream = stream;
                replikScreenShareVideo = video;
                video.srcObject = stream;
                await video.play().catch(() => {});
                stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => {
                  if (replikScreenShareStream === stream) void stopReplikScreenShare();
                  showToast('اشتراک صفحه توسط مرورگر متوقف شد.');
                }, { once: true }));
                if (orbitLiveCallActive && orbitLiveSetupReady) startOrbitLiveScreenFrames();
                showToast(orbitLiveCallActive ? 'اشتراک زنده صفحه به Gemini Live متصل شد.' : 'اشتراک صفحه فعال شد؛ برای ارسال زنده، تماس Gemini Live را روشن کن.');
              }).catch(error => {
                if (error?.name !== 'AbortError' && error?.name !== 'NotAllowedError') showToast(error?.message || 'اشتراک صفحه شروع نشد.');
                else showToast('درخواست اشتراک صفحه لغو شد.');
              });
            }
          });
        });

        curtainGrid.querySelectorAll('[data-curtain-approval]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.approval = btn.getAttribute('data-curtain-approval');
            el('approvalLabel').textContent = state.approval;
            closeCurtain();
          });
        });

        composerCurtain.classList.add('open');
        composerCurtain.setAttribute('aria-hidden', 'false');
      }

      function closeAllDropdowns() {
        document.querySelectorAll('.popover-menu').forEach((m) => { m.hidden = true; });
        if (profileDropdown) {
          profileDropdown.classList.remove('open');
          profileDropdown.setAttribute('aria-hidden', 'true');
          const profBtn = el('openSettingsProfile');
          if (profBtn) profBtn.setAttribute('aria-expanded', 'false');
        }
        closeCurtain();
      }

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.popover-menu') &&
            !e.target.closest('#profileDropdown') &&
            !e.target.closest('#openSettingsProfile') &&
            !e.target.closest('#composerCurtain') &&
            !e.target.closest('#brandMenuBtn') &&
            !e.target.closest('#notifBtn') &&
            !e.target.closest('#attachBtn') &&
            !e.target.closest('#approvalBtn') &&
            !e.target.closest('#modelBtn') &&
            !e.target.closest('#activeModelBtn')) {
          closeAllDropdowns();
        }
      });

      // Toggle Sidebar with smooth animation. Keep an always-visible reopen control in the workspace.
      const sidebarToggleButtons = [el('toggleSidebarBtn'), el('reopenSidebarBtn')].filter(Boolean);
      function syncSidebarToggle() {
        const collapsed = sidebar.classList.contains('collapsed');
        const reopenButton = el('reopenSidebarBtn');
        if (reopenButton) reopenButton.hidden = !collapsed;
        sidebarToggleButtons.forEach((button) => button.setAttribute('aria-expanded', String(!collapsed)));
      }
      function toggleSidebar() {
        sidebar.classList.toggle('collapsed');
        syncSidebarToggle();
      }
      sidebarToggleButtons.forEach((button) => button.addEventListener('click', toggleSidebar));
      syncSidebarToggle();

      // Dropdown toggles
      let modelDropdownTrigger = null;
      function placeModelDropdown(trigger, menu) {
 if (!trigger || !menu) return;
 const rect = trigger.getBoundingClientRect();
 const width = Math.min(460, window.innerWidth - 24);
 // getBoundingClientRect() returns viewport coordinates; use the viewport as the containing block.
 menu.style.position = 'fixed';
 menu.style.zIndex = '220';
 menu.style.width = width + 'px';
 const height = Math.min(Math.max(180, menu.offsetHeight || 340), window.innerHeight - 28);
 const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.right - width));
 const above = rect.top - height - 10;
 const top = above >= 12 ? above : Math.max(12, Math.min(window.innerHeight - height - 12, rect.bottom + 10));
 menu.style.left = left + 'px'; menu.style.top = top + 'px';
 menu.style.right = 'auto'; menu.style.bottom = 'auto'; menu.style.transform = 'none';
}
      function toggleDropdown(btnId, menuId) {
        el(btnId).addEventListener('click', (e) => {
          e.stopPropagation();
          const menu = el(menuId); const wasHidden = menu.hidden;
          closeAllDropdowns(); menu.hidden = !wasHidden;
          if (menuId === 'modelDropdown' && wasHidden) {
            modelDropdownTrigger = el(btnId);
            placeModelDropdown(modelDropdownTrigger, menu);
            void refreshAIModelStatus();
          }
        });
      }
      toggleDropdown('brandMenuBtn', 'brandDropdown');
      toggleDropdown('notifBtn', 'notifDropdown');

      el('attachBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        openCurtain('attach');
      });
      el('approvalBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        openCurtain('approval');
      });
      el('curtainCloseBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        closeCurtain();
      });

      // Artifact / File Registry & Right-Side Split Panel
      const fileRegistry = new Map();
      let fileSeq = 1;
      let activeArtifactId = null;
      let activeArtifactTab = 'preview';

      function formatFileSize(bytes) {
        if (!bytes && bytes !== 0) return 'File';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
      }

      function registerArtifactFile(fileObj) {
        const id = fileObj.id || ('file-' + (fileSeq++));
        const record = {
          id,
          name: fileObj.name || 'untitled.txt',
          icon: fileObj.icon || '📄',
          kind: fileObj.kind || 'code',
          badge: fileObj.badge || 'FILE',
          meta: fileObj.meta || 'Document',
          content: fileObj.content || '',
          dataUrl: fileObj.dataUrl || ''
        };
        fileRegistry.set(id, record);
        return record;
      }

      function attachLocalFile(file, isImage) {
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        const isHtml = ext === 'html' || ext === 'htm';
        const isMd = ext === 'md' || ext === 'markdown';
        const isTextLike = isHtml || isMd || ['txt', 'js', 'ts', 'jsx', 'tsx', 'css', 'json', 'py', 'svg', 'csv', 'yml', 'yaml', 'xml', 'sh'].includes(ext);

        const rec = registerArtifactFile({
          name: file.name,
          icon: isImage ? '🖼️' : '📄',
          kind: isImage ? 'image' : (isHtml ? 'html' : (isMd ? 'markdown' : 'code')),
          badge: isImage ? 'IMAGE' : (ext ? ext.toUpperCase() : 'FILE'),
          meta: formatFileSize(file.size),
          content: isImage ? ('Image file: ' + file.name + ' (' + formatFileSize(file.size) + ')') : ('Loading ' + file.name + '...')
        });

        rec.file = file;
        state.attachments.push(rec);
        renderChips();
        syncComposerPrimaryAction();

        if (isImage) {
          const reader = new FileReader();
          reader.onload = () => {
            rec.dataUrl = String(reader.result || '');
            if (activeArtifactId === rec.id) renderArtifactBody();
          };
          reader.readAsDataURL(file);
        } else if (isTextLike) {
          const reader = new FileReader();
          reader.onload = () => {
            rec.content = String(reader.result || '');
            if (activeArtifactId === rec.id) renderArtifactBody();
          };
          reader.readAsText(file);
        } else {
          rec.content = 'Binary file: ' + file.name + '\nSize: ' + formatFileSize(file.size) + '\nType: ' + (file.type || 'application/octet-stream');
        }
      }

      // Composer + Menu & Attachment Chips
      function renderChips() {
        if (state.attachments.length === 0) {
          composerChips.hidden = true;
          composerChips.innerHTML = '';
          return;
        }
        composerChips.hidden = false;
        composerChips.innerHTML = state.attachments.map((item, idx) =>
          '<span class="attach-chip">' +
            '<span>' + item.icon + ' ' + item.name.replace(/</g, '&lt;') + '</span>' +
            '<button type="button" data-rm-chip="' + idx + '" aria-label="Remove attachment">×</button>' +
          '</span>'
        ).join('');
        composerChips.querySelectorAll('[data-rm-chip]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.attachments.splice(Number(btn.getAttribute('data-rm-chip')), 1);
            renderChips();
            syncComposerPrimaryAction();
          });
        });
      }

      fileAttachInput.addEventListener('change', () => {
        Array.from(fileAttachInput.files || []).forEach((f) => {
          attachLocalFile(f, f.type && f.type.startsWith('image/'));
        });
        fileAttachInput.value = '';
      });

      el('imageAttachInput').addEventListener('change', () => {
        Array.from(el('imageAttachInput').files || []).forEach((f) => {
          attachLocalFile(f, true);
        });
        el('imageAttachInput').value = '';
      });

      document.querySelectorAll('[data-suggest]').forEach((btn) => {
        btn.addEventListener('click', () => {
          composerInput.value = btn.getAttribute('data-suggest');
          composerInput.dispatchEvent(new Event('input'));
          sendMessage();
        });
      });

      const modelDropdownHost = el('modelDropdown');
      const modelProviderList = el('modelProviderList');
      const modelModelsDropdown = el('modelModelsDropdown');
      const modelModelsList = el('modelModelsList');
      const modelModelsTitle = el('modelModelsTitle');
      const modelBackBtn = el('modelBackBtn');
      let activeModelProvider = null;
      function positionModelSubmenu() {
        if (!modelDropdownHost || !modelModelsDropdown || modelModelsDropdown.hidden) return;
        const parent = modelDropdownHost.getBoundingClientRect();
        const width = Math.min(320, window.innerWidth - 24);
        const canRight = parent.right + width + 10 <= window.innerWidth - 8;
        const canLeft = parent.left - width - 10 >= 8;
        const overlay = !canRight && !canLeft;
        modelModelsDropdown.style.position = 'fixed';
        modelModelsDropdown.style.top = (overlay ? parent.top + 8 : Math.max(12, Math.min(parent.top, window.innerHeight - Math.min(430, window.innerHeight - 24) - 12))) + 'px';
        modelModelsDropdown.style.left = canRight ? (parent.right + 10) + 'px' : (overlay ? (parent.left + 8) + 'px' : 'auto');
        modelModelsDropdown.style.right = canRight || overlay ? 'auto' : (window.innerWidth - parent.left + 10) + 'px';
        modelModelsDropdown.style.width = (overlay ? Math.max(220, parent.width - 16) : width) + 'px';
        modelModelsDropdown.style.maxHeight = (overlay ? Math.max(180, parent.height - 16) : Math.min(430, window.innerHeight - 24)) + 'px';
      }
      window.addEventListener('resize', () => {
        if (!el('modelDropdown')?.hidden) { placeModelDropdown(modelDropdownTrigger, el('modelDropdown')); positionModelSubmenu(); }
      });
      function closeModelSubmenu() {
        if (modelModelsDropdown) { modelModelsDropdown.hidden = true; modelModelsDropdown.style.position = ''; modelModelsDropdown.style.left = ''; modelModelsDropdown.style.right = ''; modelModelsDropdown.style.top = ''; modelModelsDropdown.style.width = ''; modelModelsDropdown.style.maxHeight = ''; }
        modelProviderList?.querySelectorAll('[data-provider]').forEach(item => item.setAttribute('aria-expanded', 'false'));
        activeModelProvider = null;
      }
      modelBackBtn?.addEventListener('click', (event) => {
        event.stopPropagation();
        closeModelSubmenu();
      });
      modelDropdownHost?.addEventListener('click', (event) => {
        const providerButton = event.target.closest('[data-provider]');
        if (providerButton) {
          event.stopPropagation();
          const providerId = providerButton.getAttribute('data-provider');
          const definition = modelProviderCatalog.find(item => item.id === providerId);
          if (!definition) return;
          activeModelProvider = providerId;
          modelProviderList.querySelectorAll('[data-provider]').forEach(item =>
            item.setAttribute('aria-expanded', String(item === providerButton)));
          renderProviderModels(definition, window.REPLIK_MODEL_STATUS || null);
          modelModelsTitle.textContent = definition.label;
          modelModelsDropdown.hidden = false;
          requestAnimationFrame(positionModelSubmenu);
          return;
        }
        const btn = event.target.closest('[data-model]');
        if (!btn || btn.disabled) return;
        const provider = btn.getAttribute('data-model');
        if (!modelCatalog[provider]) return;
        state.model = provider;
        state.modelId = btn.getAttribute('data-model-id') || modelCatalog[provider].id;
        state.modelLabel = btn.getAttribute('data-model-label') || modelCatalog[provider].label;
        state.effort = btn.getAttribute('data-provider-label') || modelCatalog[provider].provider;
        syncModelLabels();
        modelModelsList?.querySelectorAll('[data-model]').forEach(item => item.setAttribute('aria-pressed', String(item === btn)));
        savePrefs();
        closeAllDropdowns();
      });

      // Theme switcher (Dark/Light color mode + 4 accent palettes)
      const themes = {
        Midnight: { main: '#262624', sidebar: '#1f1f1d', surface: '#2c2c2a', composer: '#30302e', accent: '#d97757', glow: 'rgba(217, 119, 87, 0.09)', lightGlow: 'rgba(217, 119, 87, 0.06)' },
        Nordic:   { main: '#0e141b', sidebar: '#121a24', surface: '#17212d', composer: '#161f2b', accent: '#38bdf8', glow: 'rgba(56, 189, 248, 0.09)', lightGlow: 'rgba(14, 165, 233, 0.07)' },
        Emerald:  { main: '#0c1311', sidebar: '#111a17', surface: '#16221e', composer: '#15201c', accent: '#10b981', glow: 'rgba(16, 185, 129, 0.08)', lightGlow: 'rgba(16, 185, 129, 0.06)' },
        Amethyst: { main: '#110f17', sidebar: '#171420', surface: '#1d1928', composer: '#1b1825', accent: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.09)', lightGlow: 'rgba(139, 92, 246, 0.07)' }
      };

      function applyTheme(name) {
        const t = themes[name] || themes.Midnight;
        state.settings.theme = name;
        const isLight = state.settings.colorMode === 'Light';
        const root = document.documentElement.style;
        root.setProperty('--bg-shell', isLight ? '#e3e7ee' : (name === 'Midnight' ? '#262624' : '#09090b'));
        root.setProperty('--bg-main', isLight ? '#f4f6f9' : t.main);
        root.setProperty('--bg-sidebar', isLight ? '#ebeff5' : t.sidebar);
        root.setProperty('--bg-surface', isLight ? '#fafbfd' : t.surface);
        root.setProperty('--bg-composer', isLight ? '#fafbfd' : t.composer);
        root.setProperty('--accent-blue', t.accent);
        root.setProperty('--accent-glow', isLight ? t.lightGlow : t.glow);
      }

      function applyColorMode(mode) {
        const normalized = mode === 'Light' ? 'Light' : 'Dark';
        state.settings.colorMode = normalized;
        document.documentElement.classList.toggle('light', normalized === 'Light');
        document.documentElement.classList.toggle('dark', normalized !== 'Light');
        applyTheme(state.settings.theme);
      }

      // Profile menu: use delegated, guarded handlers so the menu remains
      // operable in both the browser workspace and the packaged desktop WebView.
      const profileTrigger = el('openSettingsProfile');
      if (profileTrigger && profileDropdown) {
        const setProfileMenuOpen = (open) => {
          profileDropdown.classList.toggle('open', open);
          profileDropdown.setAttribute('aria-hidden', open ? 'false' : 'true');
          profileTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (open) profileDropdown.style.pointerEvents = 'auto';
          else profileDropdown.style.pointerEvents = '';
        };

        profileTrigger.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          const shouldOpen = !profileDropdown.classList.contains('open');
          closeAllDropdowns();
          setProfileMenuOpen(shouldOpen);
        }, true);

        profileDropdown.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-profile-act]');
          if (!btn) return;
          e.preventDefault();
          e.stopPropagation();
          const act = btn.getAttribute('data-profile-act');
          setProfileMenuOpen(false);
          if (act === 'plus') openSettingsTab('account');
          else if (act === 'personalization') openSettingsTab('personalization');
          else if (act === 'profile' || act === 'account') openSettingsTab('account');
          else if (act === 'settings') openSettingsTab('general');
          else if (act === 'help') showToast('Shortcuts: ⌘K Search • ⌘, Settings • ⌃Space ORBIT');
          else if (act === 'logout') { if (typeof Auth !== 'undefined' && typeof Auth.logout === 'function') Auth.logout(); else showToast('Sign-out is unavailable in this runtime.'); }
        });

        profileTrigger.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            profileTrigger.click();
          }
          if (e.key === 'Escape') setProfileMenuOpen(false);
        });

        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && profileDropdown.classList.contains('open')) {
            setProfileMenuOpen(false);
            profileTrigger.focus();
          }
        });
      }

      // REPLIK ORBIT uses the existing top-center HUD. No secondary panel is created.
      let orbitVoiceRecorder = null;
      let orbitVoiceStream = null;
      let orbitVoiceChunks = [];
      let orbitVoiceBusy = false;
      let orbitVoiceDiscard = false;
      let orbitWakeActive = false;
      let orbitWakeStream = null;
      let orbitWakeRecorder = null;
      let orbitWakeTimer = null;
      let orbitWakeArmedUntil = 0;
      let orbitWakeBusy = false;
      let orbitWakeGeneration = 0;
      let orbitMicPermissionGranted = false;
      let orbitLiveCallActive = false;
      let orbitLiveSocket = null;
      let orbitLiveSessionId = null;
      let orbitLiveSetupReady = false;
      let orbitLiveInputContext = null;
      let orbitLiveMicStream = null;
      let orbitLiveMicSource = null;
      let orbitLiveProcessor = null;
      let orbitLiveMicWorklet = null;
      let orbitLiveSilentGain = null;
      let orbitLivePendingAudioFrames = [];
      let orbitLiveAudioFlushTimer = null;
      let orbitLiveDroppedAudioFrames = 0;
      const ORBIT_LIVE_AUDIO_DIRECT_LIMIT = 48000;
      const ORBIT_LIVE_AUDIO_FLUSH_LIMIT = 24000;
      const ORBIT_LIVE_AUDIO_BACKLOG_LIMIT = 48000;
      const ORBIT_LIVE_AUDIO_QUEUE_FRAMES = 25;
      let orbitLiveOutputContext = null;
      let orbitLiveNextAudioTime = 0;
      let orbitLiveAudioSources = [];
      let orbitLiveScreenTimer = null;
      let orbitLiveHeartbeatTimer = null;
      let orbitLiveHeartbeatInFlight = false;
      let orbitLiveHeartbeatRequestId = 0;
      let orbitLiveHeartbeatFailures = 0;
      let orbitLiveConnectTimer = null;
      let orbitLiveUserTranscript = '';
      let orbitLiveModelTranscript = '';
      let orbitLiveSaving = false;
      let orbitLiveSuppressOutput = false;
      let orbitLiveGeneration = 0;
      let orbitLivePhase = 'idle';
      let orbitLivePhaseDetail = '';

      const ORBIT_LIVE_TRANSITIONS = {
        idle: ['requesting_permissions', 'failed'],
        requesting_permissions: ['connecting', 'stopping', 'failed'],
        connecting: ['starting_media', 'stopping', 'failed'],
        starting_media: ['ready', 'stopping', 'failed'],
        ready: ['stopping', 'failed'],
        stopping: ['idle'],
        failed: ['requesting_permissions', 'stopping', 'idle']
      };

      function setOrbitLivePhase(next, detail = '') {
        if (next !== orbitLivePhase && !ORBIT_LIVE_TRANSITIONS[orbitLivePhase]?.includes(next)) {
          console.warn('Gemini Live invalid phase transition:', orbitLivePhase, '->', next);
          return false;
        }
        orbitLivePhase = next; orbitLivePhaseDetail = String(detail || '');
        const fa = state.settings.language === 'Persian';
        const labels = {
          idle: fa ? 'تماس صوتی خاموش است' : 'Voice call is off',
          requesting_permissions: fa ? 'در حال دریافت مجوز میکروفون…' : 'Requesting microphone permission…',
          connecting: fa ? 'در حال اتصال به Gemini Live…' : 'Connecting to Gemini Live…',
          starting_media: fa ? 'در حال آماده‌سازی صدا…' : 'Preparing audio…',
          ready: fa ? 'تماس زنده فعال است؛ صحبت کن.' : 'Live call connected · Speak now',
          stopping: fa ? 'در حال توقف تماس…' : 'Stopping call…',
          failed: fa ? 'اتصال ناموفق بود' : 'Live connection failed'
        };
        if (voiceCallBtn) {
          voiceCallBtn.disabled = next === 'stopping';
          voiceCallBtn.setAttribute('aria-pressed', orbitLiveCallActive ? 'true' : 'false');
          voiceCallBtn.title = labels[next]; voiceCallBtn.setAttribute('aria-label', labels[next]);
        }
        if (next === 'failed' && detail) showToast(labels[next] + ': ' + detail);
        syncComposerPrimaryAction(); return true;
      }

      function speakOrbitReply(text) {
        if (orbitLiveCallActive || !orbitWakeActive || !state.settings.voiceReplies || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
        const clean = String(text || '').replace(/<[^>]*>/g, ' ').replace(/[*_#>]/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 900);
        if (!clean) return false;
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(clean);
          utterance.onerror = event => window.REPLIK_ORBIT_HUD?.('پخش پاسخ صوتی در دسترس نیست: ' + (event?.error || 'خطای گفتار'));
          const isFa = state.settings.language === 'Persian';
          utterance.lang = isFa ? 'fa-IR' : 'en-US';
          utterance.rate = 1;
          const voices = window.speechSynthesis.getVoices?.() || [];
          const preferred = voices.find(voice => voice.lang?.toLowerCase().startsWith(isFa ? 'fa' : 'en'));
          if (preferred) utterance.voice = preferred;
          window.speechSynthesis.speak(utterance);
          return true;
        } catch (error) {

          return false;
        }
      }

      async function closeLiveSessionById(sessionId) {
        if (!sessionId || typeof API_BASE_URL === 'undefined' || typeof Auth === 'undefined' || !Auth.get()) return;
        try {
          await fetch(API_BASE_URL + '/ai/voice/session/close', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...Auth.headers() },
            body: JSON.stringify({ sessionId }),
            keepalive: true
          });
        } catch (_) {}
      }
      function orbitLiveAppendTranscript(current, chunk) {
        const nextText = String(chunk || '').trim();
        if (!nextText) return current;
        if (!current) return nextText;
        if (nextText === current || current.endsWith(nextText)) return current;
        if (nextText.startsWith(current)) return nextText;
        if (current.startsWith(nextText)) return current;
        return current + ' ' + nextText;
      }
      function orbitLiveExtractCommand(text) {
        const source = String(text || '').replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').trim();
        const match = /اوربیت|اُربیت|orbit/i.exec(source);
        return match ? source.slice(match.index + match[0].length).replace(/^[\s،,:;.!؟-]+/, '').trim() : '';
      }
      function orbitLiveFloatToPcm16(input) {
        const output = new Int16Array(input.length);
        for (let i = 0; i < input.length; i += 1) {
          const sample = Math.max(-1, Math.min(1, input[i]));
          output[i] = sample < 0 ? sample * 32768 : sample * 32767;
        }
        return output;
      }
      function orbitLiveResample(input, sourceRate, targetRate) {
        if (sourceRate === targetRate) return input;
        const ratio = sourceRate / targetRate;
        const output = new Float32Array(Math.max(1, Math.round(input.length / ratio)));
        for (let i = 0; i < output.length; i += 1) {
          const position = i * ratio;
          const index = Math.floor(position);
          const fraction = position - index;
          const left = input[index] || 0;
          const right = input[index + 1] === undefined ? left : input[index + 1];
          output[i] = left + (right - left) * fraction;
        }
        return output;
      }
      function orbitLiveBytesToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        }
        return btoa(binary);
      }
      function orbitLiveBase64ToPcm16(encoded) {
        const binary = atob(encoded);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        const aligned = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        return new Int16Array(aligned);
      }
      function orbitLiveTransmitAudioFrame(socket, pcm) {
        try {
          socket.send(JSON.stringify({ realtimeInput: { audio: { data: orbitLiveBytesToBase64(pcm.buffer), mimeType: 'audio/pcm;rate=16000' } } }));
          return true;
        } catch (error) {
          console.warn('ORBIT Gemini Live audio send failed:', error);
          return false;
        }
      }
      function stopOrbitLiveAudioFlush() {
        if (orbitLiveAudioFlushTimer) clearInterval(orbitLiveAudioFlushTimer);
        orbitLiveAudioFlushTimer = null;
        orbitLivePendingAudioFrames = [];
      }
      function scheduleOrbitLiveAudioFlush() {
        if (orbitLiveAudioFlushTimer) return;
        orbitLiveAudioFlushTimer = setInterval(() => {
          const socket = orbitLiveSocket;
          if (!orbitLiveCallActive || !orbitLiveSetupReady || !socket || socket.readyState !== WebSocket.OPEN) {
            stopOrbitLiveAudioFlush();
            return;
          }
          // Wait for the browser's outbound queue to drain, then catch up using
          // a bounded half-second ring buffer instead of dropping every new frame.
          if (socket.bufferedAmount > ORBIT_LIVE_AUDIO_FLUSH_LIMIT) return;
          let sent = 0;
          while (orbitLivePendingAudioFrames.length &&
                 socket.bufferedAmount <= ORBIT_LIVE_AUDIO_BACKLOG_LIMIT &&
                 sent < ORBIT_LIVE_AUDIO_QUEUE_FRAMES) {
            const frame = orbitLivePendingAudioFrames.shift();
            if (!orbitLiveTransmitAudioFrame(socket, frame)) {
              orbitLivePendingAudioFrames.unshift(frame);
              break;
            }
            sent += 1;
          }
          if (!orbitLivePendingAudioFrames.length) {
            if (orbitLiveDroppedAudioFrames > 0) {

              orbitLiveDroppedAudioFrames = 0;
            }
            clearInterval(orbitLiveAudioFlushTimer);
            orbitLiveAudioFlushTimer = null;
          }
        }, 20);
      }
      function orbitLiveSendAudio(pcm) {
        const socket = orbitLiveSocket;
        if (!orbitLiveCallActive || !orbitLiveSetupReady || !socket || socket.readyState !== WebSocket.OPEN) return;
        if (socket.bufferedAmount <= ORBIT_LIVE_AUDIO_DIRECT_LIMIT && !orbitLivePendingAudioFrames.length) {
          orbitLiveTransmitAudioFrame(socket, pcm);
          return;
        }
        if (orbitLivePendingAudioFrames.length >= ORBIT_LIVE_AUDIO_QUEUE_FRAMES) {
          orbitLivePendingAudioFrames.shift();
          orbitLiveDroppedAudioFrames += 1;
        }
        orbitLivePendingAudioFrames.push(new Int16Array(pcm));
        scheduleOrbitLiveAudioFlush();
      }
      function orbitLiveClearPlayback() {
        orbitLiveAudioSources.forEach(source => { try { source.stop(); } catch (_) {} });
        orbitLiveAudioSources = [];
        orbitLiveNextAudioTime = orbitLiveOutputContext ? orbitLiveOutputContext.currentTime : 0;
      }
      function orbitLivePlayAudio(encoded, mimeType) {
        if (orbitLiveSuppressOutput || !orbitLiveCallActive || !orbitLiveOutputContext) return;
        try {
          const context = orbitLiveOutputContext;
          if (context.state !== 'running') void context.resume();
          const pcm = orbitLiveBase64ToPcm16(encoded);
          if (!pcm.length) return;
          const rateMatch = String(mimeType || '').match(/rate=(\d+)/i);
          const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
          const buffer = context.createBuffer(1, pcm.length, sampleRate);
          const channel = buffer.getChannelData(0);
          for (let i = 0; i < pcm.length; i += 1) channel[i] = pcm[i] / 32768;
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(context.destination);
          const now = context.currentTime;
          if (orbitLiveNextAudioTime < now - 0.08) orbitLiveNextAudioTime = now + 0.03;
          source.start(orbitLiveNextAudioTime);
          orbitLiveNextAudioTime += buffer.duration;
          orbitLiveAudioSources.push(source);
          source.onended = () => { orbitLiveAudioSources = orbitLiveAudioSources.filter(item => item !== source); };
        } catch (error) {
          console.error('ORBIT Gemini Live audio playback failed:', error);

        }
      }
      function stopOrbitLiveMicrophone() {
        if (orbitLiveMicWorklet) {
          try { orbitLiveMicWorklet.port.onmessage = null; orbitLiveMicWorklet.port.postMessage({ type: 'stop' }); } catch (_) {}
          try { orbitLiveMicWorklet.disconnect(); } catch (_) {}
          orbitLiveMicWorklet = null;
        }
        if (orbitLiveProcessor) { try { orbitLiveProcessor.disconnect(); } catch (_) {} orbitLiveProcessor.onaudioprocess = null; orbitLiveProcessor = null; }
        if (orbitLiveMicSource) { try { orbitLiveMicSource.disconnect(); } catch (_) {} orbitLiveMicSource = null; }
        if (orbitLiveSilentGain) { try { orbitLiveSilentGain.disconnect(); } catch (_) {} orbitLiveSilentGain = null; }
        if (orbitLiveMicStream) { orbitLiveMicStream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} }); orbitLiveMicStream = null; }
        if (orbitLiveInputContext) { const context = orbitLiveInputContext; orbitLiveInputContext = null; context.close().catch(() => {}); }
      }
      async function startOrbitLiveMicrophone(generation = orbitLiveGeneration) {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('دسترسی به میکروفون در این محیط دسکتاپ در دسترس نیست.');
        const isCurrent = () => orbitLiveCallActive && generation === orbitLiveGeneration;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true, latency: 0.02 },
          video: false
        });
        if (!isCurrent()) {
          stream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
          return;
        }
        orbitLiveMicStream = stream;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        orbitLiveInputContext = new AudioContextClass({ latencyHint: 'interactive' });
        await orbitLiveInputContext.resume();
        if (!isCurrent()) { stopOrbitLiveMicrophone(); return; }
        if (orbitLiveInputContext.state !== 'running') throw new Error('میکروفون آماده نشد؛ مجوز ورودی صدا را بررسی کن.');
        orbitLiveMicSource = orbitLiveInputContext.createMediaStreamSource(orbitLiveMicStream);
        orbitLiveSilentGain = orbitLiveInputContext.createGain();
        orbitLiveSilentGain.gain.value = 0;

        let workletReady = false;
        if (orbitLiveInputContext.audioWorklet && typeof window.AudioWorkletNode === 'function') {
          let node = null;
          try {
            const workletUrl = new URL('/orbit-audio-worklet.js', window.location.href).toString();
            await orbitLiveInputContext.audioWorklet.addModule(workletUrl);
            if (!isCurrent()) { stopOrbitLiveMicrophone(); return; }
            node = new window.AudioWorkletNode(orbitLiveInputContext, 'replik-orbit-pcm16', {
              numberOfInputs: 1,
              numberOfOutputs: 1,
              outputChannelCount: [1],
              channelCount: 1,
              channelCountMode: 'explicit',
              channelInterpretation: 'speakers'
            });
            node.port.onmessage = event => {
              if (!isCurrent() || !orbitLiveSetupReady) return;
              if (!(event.data instanceof ArrayBuffer) || event.data.byteLength !== 640) return;
              orbitLiveSendAudio(new Int16Array(event.data));
            };
            node.onprocessorerror = () => {
              if (isCurrent()) {

                void stopGeminiLiveCall();
              }
            };
            orbitLiveMicSource.connect(node);
            node.connect(orbitLiveSilentGain);
            orbitLiveMicWorklet = node;
            workletReady = true;
          } catch (error) {
            if (node) {
              try { node.port.onmessage = null; node.port.postMessage({ type: 'stop' }); node.disconnect(); } catch (_) {}
            }
            try { orbitLiveMicSource.disconnect(); } catch (_) {}
            console.warn('ORBIT AudioWorklet unavailable; using compatibility audio capture:', error);
          }
        }

        // Compatibility path for older WebView2 builds. The modern path above
        // runs on the audio rendering thread and sends bounded 20 ms PCM frames.
        if (!workletReady) {
          if (typeof orbitLiveInputContext.createScriptProcessor !== 'function') {
            throw new Error('پردازشگر صوتی در این نسخه WebView2 در دسترس نیست؛ برنامه را به‌روزرسانی کن.');
          }
          orbitLiveProcessor = orbitLiveInputContext.createScriptProcessor(4096, 1, 1);
          orbitLiveProcessor.onaudioprocess = event => {
            if (!isCurrent() || !orbitLiveSetupReady) return;
            const sampled = orbitLiveResample(event.inputBuffer.getChannelData(0), orbitLiveInputContext.sampleRate, 16000);
            orbitLiveSendAudio(orbitLiveFloatToPcm16(sampled));
          };
          orbitLiveMicSource.connect(orbitLiveProcessor);
          orbitLiveProcessor.connect(orbitLiveSilentGain);
        }
        orbitLiveSilentGain.connect(orbitLiveInputContext.destination);
        orbitLiveMicStream.getAudioTracks().forEach(track => track.addEventListener('ended', () => {
          if (isCurrent()) {
            const reason = 'اتصال میکروفون قطع شد.';

            void stopGeminiLiveCall().then(() => setOrbitLivePhase('failed', reason));
          }
        }, { once: true }));
      }
      function startOrbitLiveScreenFrames() {
        if (orbitLiveScreenTimer) clearInterval(orbitLiveScreenTimer);
        orbitLiveScreenTimer = setInterval(() => {
          const socket = orbitLiveSocket;
          // Prefer the independent chat-composer screen share; retain legacy ORBIT preview support.
          const stream = replikScreenShareStream || orbitScreenStream;
          const video = replikScreenShareStream ? replikScreenShareVideo : el('orbitScreenPreviewVideo');
          if (!orbitLiveCallActive || !orbitLiveSetupReady || !stream || !socket ||
              socket.readyState !== WebSocket.OPEN || socket.bufferedAmount > 160000 ||
              !video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
          try {
            // Send low-bandwidth live visual samples over the already-open Gemini Live socket.
            const scale = Math.min(1, 768 / Math.max(video.videoWidth, video.videoHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
            canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
            const context = canvas.getContext('2d', { alpha: false });
            if (!context) return;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const data = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
            if (!data || data.length > 180000) return;
            socket.send(JSON.stringify({ realtimeInput: { video: { mimeType: 'image/jpeg', data } } }));
          } catch (error) { console.warn('Gemini Live screen frame failed:', error); }
        }, 1000);
      }
      function stopOrbitLiveScreenFrames() {
        if (orbitLiveScreenTimer) clearInterval(orbitLiveScreenTimer);
        orbitLiveScreenTimer = null;
      }
      async function orbitLiveHeartbeat() {
        const sessionId = orbitLiveSessionId;
        const generation = orbitLiveGeneration;
        if (!sessionId || !orbitLiveCallActive || orbitLiveHeartbeatInFlight) return false;
        const requestId = ++orbitLiveHeartbeatRequestId;
        orbitLiveHeartbeatInFlight = true;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const isCurrentRequest = () =>
          requestId === orbitLiveHeartbeatRequestId &&
          generation === orbitLiveGeneration &&
          sessionId === orbitLiveSessionId &&
          orbitLiveCallActive;
        try {
          const response = await fetch(API_BASE_URL + '/ai/voice/session/heartbeat', {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...Auth.headers() },
            body: JSON.stringify({ sessionId }), signal: controller.signal, cache: 'no-store'
          });
          const data = await response.json().catch(() => ({}));
          if (!isCurrentRequest()) return false;
          if (response.status === 429 && data.code === 'LIVE_DAILY_QUOTA_EXCEEDED') throw new Error(data.message || 'سهمیه روزانه تماس زنده به پایان رسیده است.');
          if (!response.ok || !data.success) throw new Error(data.message || 'ثبت اتصال Gemini Live ناموفق بود.');
          orbitLiveHeartbeatFailures = 0;
          return true;
        } catch (error) {
          if (isCurrentRequest()) {
            orbitLiveHeartbeatFailures += 1;
            console.warn('ORBIT Gemini Live heartbeat failed:', error);
            if (orbitLiveHeartbeatFailures >= 2) {
              const reason = 'ارتباط با سرویس صوتی ناپایدار است؛ تماس متوقف می‌شود.';

              void stopGeminiLiveCall().then(() => setOrbitLivePhase('failed', reason));
            }
          }
          return false;
        } finally {
          clearTimeout(timeout);
          if (requestId === orbitLiveHeartbeatRequestId) orbitLiveHeartbeatInFlight = false;
        }
      }
      async function saveOrbitLiveTurn(userText, modelText, sessionId) {
        if (!userText || !modelText || !sessionId || orbitLiveSaving) return;
        orbitLiveSaving = true;
        try {
          const response = await fetch(API_BASE_URL + '/ai/voice/turn', {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...Auth.headers() },
            body: JSON.stringify({ conversationId: replikConversationId || undefined, sessionId, userText, modelText })
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.success) throw new Error(data.message || 'ذخیره مکالمه صوتی انجام نشد.');
          replikConversationId = data.conversationId || replikConversationId;
          if (replikConversationId) persistLastConversation(replikConversationId);
        } catch (error) {
          console.warn('ORBIT Gemini Live turn save failed:', error);
          setOrbitInlineStatus('ذخیره مکالمه صوتی انجام نشد', 'error');
        } finally {
          orbitLiveSaving = false;
        }
        state.messages.push({ role: 'user', text: userText }, { role: 'assistant', text: modelText });
        mainArea.classList.remove('is-empty-chat');
        emptyHero.hidden = true;
        chatThread.hidden = false;
        renderReplikMessage('user', userText);
        renderReplikMessage('assistant', modelText);
        void loadReplikHistory();
      }
      async function submitOrbitVoiceCommand(rawCommand) {
        const command = String(rawCommand || '').trim().slice(0, 2500);
        if (!command) return;
        if (replikBusy) {

          throw new Error('پاسخ قبلی هنوز کامل نشده است؛ فرمان صوتی را دوباره تکرار کن.');
        }
        await sendMessage({ silentVoice: true, prompt: command });
      }
      async function finishOrbitLiveTurn() {
        orbitLiveUserTranscript = '';
        orbitLiveModelTranscript = '';
        orbitLiveSuppressOutput = false;
      }
      async function stopGeminiLiveCall() {
        const sessionId = orbitLiveSessionId;
        const socket = orbitLiveSocket;
        const wasActive = orbitLiveCallActive || orbitLivePhase !== 'idle';
        orbitLiveCallActive = false;
        orbitLiveSetupReady = false;
        if (wasActive) setOrbitLivePhase('stopping');
        orbitLiveGeneration += 1;
        stopOrbitLiveAudioFlush();
        orbitLiveDroppedAudioFrames = 0;
        orbitLiveHeartbeatRequestId += 1;
        orbitLiveHeartbeatInFlight = false;
        if (orbitLiveConnectTimer) clearTimeout(orbitLiveConnectTimer);
        orbitLiveConnectTimer = null;
        orbitLiveSessionId = null;
        orbitLiveSocket = null;
        if (orbitLiveHeartbeatTimer) clearInterval(orbitLiveHeartbeatTimer);
        orbitLiveHeartbeatTimer = null;
        stopOrbitLiveScreenFrames();
        if (socket && socket.readyState === WebSocket.OPEN) {
          try { socket.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } })); } catch (_) {}
          try { socket.close(1000, 'User ended Gemini Live call'); } catch (_) {}
        } else if (socket && socket.readyState === WebSocket.CONNECTING) {
          try { socket.close(); } catch (_) {}
        }
        stopOrbitLiveMicrophone();
        orbitLiveClearPlayback();
        if (orbitLiveOutputContext) { orbitLiveOutputContext.close().catch(() => {}); orbitLiveOutputContext = null; }
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        state.micListening = false;
        setOrbitLivePhase('idle');
        // Backend session cleanup is best-effort and must not lock the control.
        if (sessionId && typeof API_BASE_URL !== 'undefined' && typeof Auth !== 'undefined' && Auth.get()) {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 2500);
          void fetch(API_BASE_URL + '/ai/voice/session/close', {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...Auth.headers() },
            body: JSON.stringify({ sessionId }), keepalive: true, signal: controller.signal
          }).catch(() => {}).finally(() => clearTimeout(timeout));
        }
        syncComposerPrimaryAction();

      }
      function shutdownOrbitPageResources() {
        const sessionId = orbitLiveSessionId;
        const liveSocket = orbitLiveSocket;

        orbitLiveCallActive = false;
        orbitWakeActive = false;
        orbitLiveSetupReady = false;
        orbitLiveGeneration += 1;
        orbitWakeGeneration += 1;
        orbitLiveHeartbeatRequestId += 1;
        orbitLiveHeartbeatInFlight = false;
        orbitLiveSessionId = null;
        orbitLiveSocket = null;

        if (orbitLiveConnectTimer) clearTimeout(orbitLiveConnectTimer);
        orbitLiveConnectTimer = null;
        if (orbitLiveHeartbeatTimer) clearInterval(orbitLiveHeartbeatTimer);
        orbitLiveHeartbeatTimer = null;
        stopOrbitLiveAudioFlush();
        stopOrbitLiveScreenFrames();

        if (liveSocket && (liveSocket.readyState === WebSocket.OPEN || liveSocket.readyState === WebSocket.CONNECTING)) {
          if (liveSocket.readyState === WebSocket.OPEN) {
            try { liveSocket.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } })); } catch (_) {}
          }
          try { liveSocket.close(1000, 'REPLIK application is closing'); } catch (_) {}
        }

        stopOrbitLiveMicrophone();
        for (const stream of [orbitVoiceStream, orbitWakeStream, orbitScreenStream, replikScreenShareStream]) {
          if (stream) stream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
        }
        if (replikScreenShareVideo) {
          try { replikScreenShareVideo.pause(); } catch (_) {}
          replikScreenShareVideo.srcObject = null;
          replikScreenShareVideo.remove();
          replikScreenShareVideo = null;
        }
        replikScreenShareStream = null;
        orbitVoiceStream = null;
        orbitWakeStream = null;
        orbitScreenStream = null;
        orbitScreenCaptureSurface = null;
        orbitMicPermissionGranted = false;
        orbitVoiceDiscard = true;

        for (const recorder of [orbitVoiceRecorder, orbitWakeRecorder]) {
          if (recorder && recorder.state !== 'inactive') {
            try { recorder.stop(); } catch (_) {}
          }
        }
        orbitVoiceRecorder = null;
        orbitWakeRecorder = null;
        orbitVoiceChunks = [];
        if (orbitWakeTimer) clearInterval(orbitWakeTimer);
        orbitWakeTimer = null;

        const previewVideo = el('orbitScreenPreviewVideo');
        if (previewVideo) {
          try { previewVideo.pause(); } catch (_) {}
          previewVideo.srcObject = null;
          previewVideo.hidden = true;
        }

        orbitLiveClearPlayback();
        if (orbitLiveOutputContext) {
          const outputContext = orbitLiveOutputContext;
          orbitLiveOutputContext = null;
          try { void outputContext.close().catch(() => {}); } catch (_) {}
        }
        if (window.speechSynthesis) {
          try { window.speechSynthesis.cancel(); } catch (_) {}
        }

        if (sessionId && typeof API_BASE_URL !== 'undefined' && typeof Auth !== 'undefined' && Auth.get()) {
          try {
            const closeHeaders = { 'Content-Type': 'application/json', ...Auth.headers() };
            void fetch(API_BASE_URL + '/ai/voice/session/close', {
              method: 'POST',
              headers: closeHeaders,
              body: JSON.stringify({ sessionId }),
              keepalive: true
            }).catch(() => {});
          } catch (_) {}
        }

        // Do not await this during pagehide. Rust owns the final guaranteed cleanup.
        try {
          const stopPromise = window.REPLIK_ORBIT?.stopAll();
          if (stopPromise && typeof stopPromise.catch === 'function') void stopPromise.catch(() => {});
        } catch (_) {}
      }

      window.addEventListener('pagehide', shutdownOrbitPageResources, { once: true });

      async function startGeminiLiveCall() {
        if (orbitLiveCallActive) return;
        if (orbitLivePhase === 'stopping') {
          throw new Error('تماس قبلی هنوز در حال آزادسازی منابع است؛ پس از پایان توقف دوباره تلاش کن.');
        }
        if (typeof API_BASE_URL === 'undefined' || typeof Auth === 'undefined' || !Auth.get()) {
          throw new Error('ابتدا وارد حساب REPLIK شو تا تماس زنده Gemini فعال شود.');
        }
        if (!window.WebSocket || !navigator.mediaDevices?.getUserMedia) throw new Error('تماس صوتی زنده در این نسخه دسکتاپ پشتیبانی نمی‌شود.');
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) throw new Error('خروجی صوتی در این محیط پشتیبانی نمی‌شود.');
        orbitLiveCallActive = true;
        setOrbitLivePhase('requesting_permissions');
        orbitLiveSetupReady = false;
        orbitLiveUserTranscript = '';
        orbitLiveModelTranscript = '';
        orbitLiveSuppressOutput = false;
        orbitLiveHeartbeatFailures = 0;
        stopOrbitLiveAudioFlush();
        orbitLiveDroppedAudioFrames = 0;
        orbitLiveGeneration += 1;
        const generation = orbitLiveGeneration;
        sendBtn?.classList.add('mic-listening','voice-active');
        if (sendBtn) sendBtn.title = 'Gemini Live call · Connecting';
        syncComposerPrimaryAction();
        try {
          // Resume output directly from the user's click before network work starts.
          orbitLiveOutputContext = new AudioContextClass({ sampleRate: 24000 });
          await orbitLiveOutputContext.resume();
          if (orbitLiveOutputContext.state !== 'running') throw new Error('خروجی صوتی آماده نشد؛ یک‌بار دیگر تماس را شروع کن.');
          if (!orbitLiveCallActive || generation !== orbitLiveGeneration) return;
          setOrbitLivePhase('connecting');
          const tokenController = new AbortController();
          const tokenTimeout = setTimeout(() => tokenController.abort(), 15000);
          let tokenResponse;
          try {
            tokenResponse = await fetch(API_BASE_URL + '/ai/voice/token', {
              method: 'POST', headers: { 'Content-Type': 'application/json', ...Auth.headers() },
              body: JSON.stringify({ persona: 'buddy', voiceName: 'Algieba' }),
              signal: tokenController.signal, cache: 'no-store'
            });
          } finally { clearTimeout(tokenTimeout); }
          const tokenData = await tokenResponse.json().catch(() => ({}));
          if (!tokenResponse.ok || !tokenData.success || !tokenData.token || !tokenData.sessionId || !tokenData.model) {
            throw new Error(tokenData.message || 'گرفتن مجوز تماس زنده Gemini ناموفق بود.');
          }
          if (!orbitLiveCallActive || generation !== orbitLiveGeneration) {
            await closeLiveSessionById(tokenData.sessionId);
            return;
          }
          orbitLiveSessionId = tokenData.sessionId;
          const socketUrl = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=' + encodeURIComponent(tokenData.token);
          const socket = new WebSocket(socketUrl);
          orbitLiveSocket = socket;
          const connectTimer = setTimeout(() => {
            if (orbitLiveCallActive && orbitLiveSocket === socket && !orbitLiveSetupReady) {
              orbitLiveConnectTimer = null;
              const reason = 'Gemini Live پاسخ نداد؛ اتصال به‌موقع برقرار نشد.';

              void stopGeminiLiveCall().then(() => setOrbitLivePhase('failed', reason));
            }
          }, 20000);
          orbitLiveConnectTimer = connectTimer;
          socket.onopen = () => {
            if (!orbitLiveCallActive || orbitLiveSocket !== socket) return;
            socket.send(JSON.stringify({
              setup: {
                model: 'models/' + tokenData.model,
                generationConfig: {
                  responseModalities: ['AUDIO'],
                  speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Algieba' } } }
                },
                historyConfig: { initialHistoryInClientContent: true },
                inputAudioTranscription: {},
                outputAudioTranscription: {}
              }
            }));
          };
          socket.onmessage = async event => {
            if (!orbitLiveCallActive || orbitLiveSocket !== socket) return;
            try {
              const raw = typeof event.data === 'string' ? event.data :
                typeof event.data?.text === 'function' ? await event.data.text() : new TextDecoder().decode(event.data);
              const packet = JSON.parse(raw);
              if (packet.error) throw new Error(packet.error.message || 'Gemini Live خطا برگرداند.');
              if (packet.goAway) showToast('اتصال Gemini Live در حال نوسازی است.');
              if (packet.setupComplete) {
                clearTimeout(connectTimer);
                if (orbitLiveConnectTimer === connectTimer) orbitLiveConnectTimer = null;
                setOrbitLivePhase('starting_media');
                orbitLiveSetupReady = true;
                const prior = (state.messages || []).slice(-16).filter(item => item && item.text && ['user', 'assistant'].includes(item.role));
                if (prior.length) {
                  socket.send(JSON.stringify({
                    clientContent: {
                      turns: prior.map(item => ({ role: item.role === 'assistant' ? 'model' : 'user', parts: [{ text: item.text }] })),
                      turnComplete: false
                    }
                  }));
                }
                await startOrbitLiveMicrophone(generation);
                if (!orbitLiveCallActive || orbitLiveSocket !== socket) return;
                if (!await orbitLiveHeartbeat()) {
                  if (!orbitLiveCallActive || generation !== orbitLiveGeneration || orbitLiveSocket !== socket) return;
                  throw new Error('ثبت اتصال تماس زنده ناموفق بود؛ دوباره تلاش کن.');
                }
                // Persist the user's microphone choice, not the current in-memory grant.
                        if (orbitLiveHeartbeatTimer) clearInterval(orbitLiveHeartbeatTimer);
                orbitLiveHeartbeatTimer = setInterval(() => { void orbitLiveHeartbeat(); }, 20000);
                startOrbitLiveScreenFrames();
                setOrbitLivePhase('ready');

                return;
              }
              const content = packet.serverContent;
              if (!content) return;
              if (content.interrupted) orbitLiveClearPlayback();
              if (content.inputTranscription?.text) {
                orbitLiveUserTranscript = orbitLiveAppendTranscript(orbitLiveUserTranscript, content.inputTranscription.text);
                if (orbitLiveExtractCommand(orbitLiveUserTranscript)) {
                  orbitLiveSuppressOutput = true;
                  orbitLiveClearPlayback();
                }

              }
              if (content.outputTranscription?.text) {
                orbitLiveModelTranscript = orbitLiveAppendTranscript(orbitLiveModelTranscript, content.outputTranscription.text);
              }
              const parts = content.modelTurn && content.modelTurn.parts;
              if (Array.isArray(parts)) {
                for (const part of parts) {
                  if (part.inlineData?.data && !orbitLiveSuppressOutput) orbitLivePlayAudio(part.inlineData.data, part.inlineData.mimeType);
                }
              }
              if (content.turnComplete) {
                await finishOrbitLiveTurn();

              }
            } catch (error) {
              console.error('ORBIT Gemini Live message failed:', error);

              void stopGeminiLiveCall().then(() => setOrbitLivePhase('failed', error?.message || String(error)));
            }
          };
          socket.onerror = () => {
            
          };
          socket.onclose = () => {
            clearTimeout(connectTimer);
            if (orbitLiveConnectTimer === connectTimer) orbitLiveConnectTimer = null;
            if (orbitLiveSocket === socket) orbitLiveSocket = null;
            if (orbitLiveCallActive && generation === orbitLiveGeneration) {
              const reason = 'تماس Gemini Live قطع شد. برای اتصال دوباره تماس را شروع کن.';

              void stopGeminiLiveCall().then(() => setOrbitLivePhase('failed', reason));
            }
          };
        } catch (error) {
          console.error('ORBIT Gemini Live startup failed:', error);
          await stopGeminiLiveCall();
          setOrbitLivePhase('failed', error?.message || String(error));
          throw error;
        }
      }
      const ORBIT_PERMISSION_PREFS_KEY = 'replik-orbit-permission-consents-v1';
      const ORBIT_PERMISSION_DEFINITIONS = [
        { key: 'screen_preview', title: 'اشتراک‌گذاری نمایشگر', detail: 'نمایشگر کاملی که از پنجره انتخاب می‌کنی به ORBIT نشان داده می‌شود.' },
        { key: 'pointer_control', title: 'کنترل نشانگر موس', detail: 'ORBIT می‌تواند نشانگر را جابه‌جا کند؛ حرکت فیزیکی موس تو فوراً کنترل را پس می‌گیرد.' },
        { key: 'app_control', title: 'اجرای برنامه‌های مجاز', detail: 'ORBIT می‌تواند برنامه‌های از پیش مجاز ویندوز و نشانی‌های وب را باز کند.' },
        { key: 'browser_control', title: 'کنترل Chrome اختصاصی ORBIT', detail: 'ORBIT می‌تواند تب‌ها را بررسی و در کادرها متن وارد کند؛ کلیک‌های حساس همچنان نیاز به تأیید دارند.' }
      ];

      function readOrbitPermissionPrefs() {
        try {
          const raw = localStorage.getItem(ORBIT_PERMISSION_PREFS_KEY);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          if (!parsed || parsed.version !== 1 || typeof parsed.permissions !== 'object') return null;
          return parsed.permissions;
        } catch (_) { return null; }
      }

      function saveOrbitPermissionPrefs(permissions) {
        try {
          const previous = readOrbitPermissionPrefs() || {};
          const next = { ...previous, ...permissions };
          localStorage.setItem(ORBIT_PERMISSION_PREFS_KEY, JSON.stringify({
            version: 1,
            savedAt: new Date().toISOString(),
            permissions: next
          }));
          return next;
        } catch (error) {
          console.warn('ORBIT permission preferences could not be saved:', error);
          return null;
        }
      }

      // The old first-run permission modal was removed. Starting ORBIT
      // no longer opens a second full-screen panel. Capabilities remain
      // disabled until the user enables them individually in REPLIK Settings.
      function requestOrbitPermissionSelection() {
        return Promise.resolve({
          permissions: {
            screen_preview: false,
            pointer_control: false,
            app_control: false,
            browser_control: false
          },
          screenPickerPromise: null
        });
      }

      async function applyOrbitPermission(api, capability, enabled) {
        const current = await api.getStatus();
        if (!!current[capability] !== !!enabled) await api.setPermission(capability, !!enabled);
      }

      async function attachOrbitScreenStream(stream) {
        orbitScreenStream = stream;
        const track = stream.getVideoTracks()[0];
        orbitScreenCaptureSurface = track?.getSettings?.().displaySurface || null;
        const video = el('orbitScreenPreviewVideo');
        if (video) {
          video.srcObject = stream;
          video.hidden = false;
          await video.play().catch(() => {});
        }
        const status = el('orbitScreenPreviewStatus');
        if (status) status.textContent = 'Screen preview active · live frames sent during Gemini Live';
        const button = el('orbitScreenPreviewBtn');
        if (button) button.textContent = 'Stop screen preview';
        if (track) track.addEventListener('ended', stopOrbitScreenPreview, { once: true });
        if (orbitLiveCallActive && orbitLiveSetupReady) startOrbitLiveScreenFrames();
      }

      function setOrbitInlineStatus(message, state = 'error') {
        const status = el('skydiveStatusText');
        const hud = el('skydiveHud');
        if (status) { status.textContent = message; status.title = message; }
        if (hud) hud.hidden = false;
        window.REPLIK_ORBIT_LIVE_STATUS?.(message, state);
      }

      async function toggleORBIT(force) {
        const shouldEnable = typeof force === 'boolean' ? force : !state.skydiveActive;
        if (!shouldEnable) {
          try {
            if (orbitVoiceRecorder && orbitVoiceRecorder.state !== 'inactive') {
              orbitVoiceDiscard = true;
              try { orbitVoiceRecorder.stop(); } catch (_) {}
            } else {
              if (orbitVoiceStream) orbitVoiceStream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
              orbitVoiceStream = null;
              orbitVoiceRecorder = null;
              orbitVoiceChunks = [];
            }
            stopOrbitScreenPreview();
            if (window.REPLIK_ORBIT) await window.REPLIK_ORBIT.stopAll();
          } catch (error) { setOrbitInlineStatus('توقف ORBIT ناموفق بود', 'error'); console.warn('ORBIT stop failed:', error); }
          state.skydiveActive = false;
          skydiveHud.hidden = true;
          skydiveBtn.classList.remove('active');
          mainArea.classList.remove('skydive-watching');
          skydivePointer.hidden = true;
          return;
        }

        if (state.skydiveActive) return;
        const selection = await requestOrbitPermissionSelection();
        if (!selection) return;
        const permissions = selection.permissions;
        const orbitWarnings = [];
        const api = window.REPLIK_ORBIT;
        if (!api) {
          setOrbitInlineStatus('پل دسکتاپ ORBIT در دسترس نیست', 'error');
          if (selection.screenPickerPromise) selection.screenPickerPromise.then(result => result?.stream?.getTracks().forEach(track => track.stop())).catch(() => {});
          return;
        }

        skydiveHud.hidden = false;
        el('skydiveStatusText').textContent = 'در حال دریافت مجوزها…';
        try {
          let status = await api.getStatus();
          if (!status.session_active) status = await api.startSession();
          if (!status.session_active) throw new Error('نشست native ORBIT فعال نشد.');

          // Save choices, not active OS grants: permissions are re-applied only
          // after the user presses ORBIT and confirms this dialog.
          await applyOrbitPermission(api, 'app_control', permissions.app_control);
          await applyOrbitPermission(api, 'browser_control', permissions.browser_control);

          let screenReady = !!orbitScreenStream;
          if (permissions.screen_preview && selection.screenPickerPromise) {
            try {
              const pickerResult = await selection.screenPickerPromise;
              if (pickerResult?.error) throw pickerResult.error;
              const stream = pickerResult?.stream;
              if (!stream || !stream.getVideoTracks().length) throw new Error('نمایشگری انتخاب نشد.');
              await api.setPermission('screen_preview', true);
              await attachOrbitScreenStream(stream);
              screenReady = true;
            } catch (error) {
              permissions.screen_preview = false;
              permissions.pointer_control = false;
              await applyOrbitPermission(api, 'screen_preview', false);
              orbitWarnings.push(error?.name === 'NotAllowedError' ? 'اشتراک نمایشگر لغو شد' : 'اشتراک نمایشگر فعال نشد');
              console.warn('ORBIT screen sharing was not enabled:', error);
              screenReady = false;
            }
          } else if (!permissions.screen_preview) {
            await stopOrbitScreenPreview();
            await applyOrbitPermission(api, 'screen_preview', false);
            screenReady = false;
          }

          const fullMonitorReady = screenReady && orbitScreenCaptureSurface === 'monitor';
          let pointerEnabled = permissions.pointer_control && fullMonitorReady;
          if (pointerEnabled) {
            // Enable briefly so the native read-only bounds query can verify that
            // relative pointer mapping is unambiguous on this one-monitor capture.
            await applyOrbitPermission(api, 'pointer_control', true);
            try {
              const bounds = await api.getScreenBounds();
              const video = el('orbitScreenPreviewVideo');
              const aspectMatches = !!video?.videoWidth && !!video?.videoHeight &&
                Math.abs((bounds.width / bounds.height) - (video.videoWidth / video.videoHeight)) <= 0.02;
              pointerEnabled = bounds.monitor_count === 1 && aspectMatches;
            } catch (error) {
              pointerEnabled = false;
              console.warn('ORBIT pointer bounds validation failed:', error);
            }
          }
          await applyOrbitPermission(api, 'pointer_control', pointerEnabled);
          if (permissions.pointer_control && !pointerEnabled) {
            permissions.pointer_control = false;
            orbitWarnings.push(fullMonitorReady
              ? 'کنترل موس به یک نمایشگر با نسبت تصویر منطبق نیاز دارد'
              : 'برای کنترل موس باید نمایشگر کامل انتخاب شود');
          }

          saveOrbitPermissionPrefs(permissions);
          status = await api.getStatus();
          state.skydiveActive = true;
          skydiveBtn.classList.add('active');
          mainArea.classList.toggle('skydive-watching', Boolean(state.settings.skydiveVision && screenReady));
          const granted = [];
          
          if (status.screen_preview && screenReady) granted.push('نمایشگر');
          if (status.pointer_control) granted.push('موس');
          if (status.app_control) granted.push('برنامه‌ها');
          if (status.browser_control) granted.push('Chrome');
          const summary = granted.length ? 'ORBIT فعال · ' + granted.join('، ') : 'ORBIT فعال است؛ هیچ مجوزی انتخاب نشد.';
          el('skydiveStatusText').textContent = [summary, ...orbitWarnings].join(' · ');
          window.REPLIK_ORBIT_HUD?.([summary, ...orbitWarnings].join(' · '));
        } catch (error) {
          try { stopOrbitScreenPreview(); await api.stopAll(); } catch (_) {}
          state.skydiveActive = false;
          skydiveBtn.classList.remove('active');
          mainArea.classList.remove('skydive-watching');
          skydiveHud.hidden = false;
          setOrbitInlineStatus('فعال‌سازی ORBIT ناموفق بود', 'error');
          el('skydiveStatusText').title = error?.message || String(error);
          console.warn('ORBIT activation failed:', error);
        }
      }

      skydiveBtn.addEventListener('click', () => { void toggleORBIT(); });
      el('skydiveStopBtn').addEventListener('click', () => { void toggleORBIT(false); });
      if (el('skydiveUsageClose')) {
        el('skydiveUsageClose').addEventListener('click', () => {
          el('skydiveUsagePill').hidden = true;
        });
      }

      // Interactive Sidebar Subviews
      function renderSubview(nav) {
        const header = title => `<div class="subview-header"><h2 class="subview-title">${title}</h2><button class="composer-pill-btn" type="button" id="backToChatBtn">بازگشت به گفتگو</button></div>`;
        const emptyState = (title, description) => { subviewPanel.innerHTML = header(title) + `<div class="subview-card"><div class="subview-card-title">${title}</div><div class="subview-card-desc">${description}</div></div>`; };
        if (nav === 'prs') {
          subviewPanel.innerHTML = header('کتابخانه من') + `<div id="libraryExamsList" class="subview-grid"><div class="subview-card">در حال دریافت اطلاعات واقعی کتابخانه…</div></div>`;
          const host = el('libraryExamsList');
          const openExam = async (id, answerKey) => {
            try {
              const response = await fetch(replikApi() + '/ai/exams/' + encodeURIComponent(id), { headers: Auth.headers(), cache: 'no-store' });
              const data = await response.json().catch(() => ({}));
              if (!response.ok || !data.exam) throw new Error(data.message || 'بازکردن آزمون ناموفق بود.');
              const exam = data.exam, content = answerKey ? exam.answerKeyHtml : exam.paperHtml;
              if (!content) throw new Error('نسخه قابل نمایش این بخش در سرور ذخیره نشده است.');
              const file = registerArtifactFile({ name: (exam.title || 'آزمون') + (answerKey ? ' — پاسخ‌نامه.html' : ' — برگه.html'), icon: '📄', kind: 'html', badge: answerKey ? 'ANSWER KEY' : 'EXAM', meta: [exam.subject, exam.grade].filter(Boolean).join(' · ') || 'کتابخانه', content });
              switchView('chat'); openArtifactPanel(file.id);
            } catch (error) { showToast(error?.message || 'بازکردن آزمون انجام نشد.'); }
          };
          (async () => {
            try {
              if (!Auth?.get()) throw new Error('برای مشاهده کتابخانه ابتدا وارد حساب شو.');
              const response = await fetch(replikApi() + '/ai/exams', { headers: Auth.headers(), cache: 'no-store' });
              const data = await response.json().catch(() => ({}));
              if (!response.ok || !Array.isArray(data.exams)) throw new Error(data.message || 'دریافت کتابخانه ناموفق بود.');
              host.replaceChildren();
              if (!data.exams.length) { const empty = document.createElement('div'); empty.className = 'subview-card'; empty.textContent = 'هنوز آزمونی در کتابخانه ذخیره نشده است.'; host.appendChild(empty); return; }
              data.exams.forEach(exam => {
                const card = document.createElement('article'); card.className = 'subview-card';
                const title = document.createElement('div'); title.className = 'subview-card-title'; title.textContent = exam.title || 'آزمون ذخیره‌شده';
                const meta = document.createElement('div'); meta.className = 'subview-card-desc'; meta.textContent = [exam.subject, exam.grade, exam.questionCount ? exam.questionCount + ' سؤال' : '', exam.duration].filter(Boolean).join(' · ');
                const status = document.createElement('span'); status.className = 'status-chip'; status.textContent = exam.status === 'completed' ? 'تکمیل‌شده' : exam.status === 'in_progress' ? 'در حال انجام' : 'شروع‌نشده';
                const actions = document.createElement('div'); actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;';
                const paper = document.createElement('button'); paper.type = 'button'; paper.className = 'connector-btn'; paper.textContent = 'نمایش برگه'; paper.addEventListener('click', () => openExam(exam.id, false)); actions.appendChild(paper);
                if (!exam.legacy) { const key = document.createElement('button'); key.type = 'button'; key.className = 'connector-btn'; key.textContent = 'پاسخ‌نامه'; key.addEventListener('click', () => openExam(exam.id, true)); actions.appendChild(key); }
                card.append(title, meta, status, actions); host.appendChild(card);
              });
            } catch (error) { host.replaceChildren(); const note = document.createElement('div'); note.className = 'subview-card'; note.textContent = error?.message || 'کتابخانه در دسترس نیست.'; host.appendChild(note); }
          })();
        } else if (nav === 'scheduled') {
          subviewPanel.innerHTML = header('برنامه‌های من') + `
            <div id="studentPlanSummary" class="subview-card" style="margin-bottom:12px;">در حال دریافت برنامه‌های ذخیره‌شده از حساب کاربری…</div>
            <div id="studentPlansList" class="subview-grid"><div class="subview-card">در حال بارگذاری…</div></div>`;
          const summaryHost = el('studentPlanSummary');
          const plansHost = el('studentPlansList');
          const loadStudentPlans = async () => {
            if (!plansHost) return;
            plansHost.replaceChildren();
            const loading = document.createElement('div');
            loading.className = 'subview-card';
            loading.textContent = 'در حال دریافت برنامه‌های ثبت‌شده…';
            plansHost.appendChild(loading);
            try {
              if (typeof Auth === 'undefined' || !Auth.get()) throw new Error('برای مشاهده برنامه‌های ذخیره‌شده ابتدا وارد حساب شو.');
              const response = await fetch(replikApi() + '/plans', { headers: Auth.headers(), cache: 'no-store' });
              const data = await response.json().catch(() => ({}));
              if (!response.ok || !Array.isArray(data.plans)) throw new Error(data.message || (response.status === 403 ? 'این بخش برای حساب دانش‌آموزی فعال است.' : 'دریافت برنامه‌ها ناموفق بود.'));
              const summary = data.summary || {};
              if (summaryHost) summaryHost.textContent = [
                'روزهای برنامه‌ریزی‌شده: ' + (Number(summary.dayCount) || 0),
                'فعالیت‌ها: ' + (Number(summary.taskCount) || 0),
                'انجام‌شده: ' + (Number(summary.completedCount) || 0),
                'باقی‌مانده: ' + (Number(summary.pendingCount) || 0)
              ].join(' · ');
              plansHost.replaceChildren();
              if (!data.plans.length) {
                const empty = document.createElement('div');
                empty.className = 'subview-card';
                empty.textContent = 'هنوز برنامه‌ای در حساب ذخیره نشده است.';
                plansHost.appendChild(empty);
                return;
              }
              data.plans.forEach(day => {
                const card = document.createElement('article');
                card.className = 'subview-card';
                const title = document.createElement('div');
                title.className = 'subview-card-title';
                title.textContent = day.date || 'روز بدون تاریخ';
                card.appendChild(title);
                if (day.note) {
                  const note = document.createElement('div');
                  note.className = 'subview-card-desc';
                  note.textContent = day.note;
                  card.appendChild(note);
                }
                const tasks = Array.isArray(day.tasks) ? day.tasks : [];
                if (!tasks.length) {
                  const emptyDay = document.createElement('div');
                  emptyDay.className = 'subview-card-desc';
                  emptyDay.textContent = 'برای این روز فعالیتی ثبت نشده است.';
                  card.appendChild(emptyDay);
                }
                tasks.forEach(task => {
                  const row = document.createElement('div');
                  row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid var(--border-subtle);';
                  const copy = document.createElement('div');
                  copy.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:3px;';
                  const taskTitle = document.createElement('div');
                  taskTitle.className = 'subview-card-title';
                  taskTitle.textContent = task.title || 'فعالیت بدون عنوان';
                  const meta = document.createElement('div');
                  meta.className = 'subview-card-desc';
                  const typeLabels = { study: 'مطالعه', video: 'ویدئو', test: 'آزمون', note: 'یادداشت' };
                  meta.textContent = [typeLabels[task.type] || task.type, [task.start, task.end].filter(Boolean).join(' تا ')].filter(Boolean).join(' · ');
                  copy.append(taskTitle, meta);
                  const done = document.createElement('button');
                  done.type = 'button';
                  done.className = 'connector-btn';
                  done.textContent = task.done ? 'انجام‌شده' : 'علامت‌گذاری انجام';
                  done.setAttribute('aria-pressed', String(Boolean(task.done)));
                  done.addEventListener('click', async () => {
                    if (!task.id) return;
                    done.disabled = true;
                    try {
                      const update = await fetch(replikApi() + '/plans/' + encodeURIComponent(day.date) + '/tasks/' + encodeURIComponent(task.id), {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', ...Auth.headers() },
                        body: JSON.stringify({ done: !task.done })
                      });
                      const result = await update.json().catch(() => ({}));
                      if (!update.ok || !result.ok) throw new Error(result.message || 'به‌روزرسانی فعالیت انجام نشد.');
                      await loadStudentPlans();
                    } catch (error) {
                      done.disabled = false;
                      showToast(error?.message || 'به‌روزرسانی فعالیت ناموفق بود.');
                    }
                  });
                  row.append(copy, done);
                  card.appendChild(row);
                });
                plansHost.appendChild(card);
              });
            } catch (error) {
              plansHost.replaceChildren();
              const note = document.createElement('div');
              note.className = 'subview-card';
              note.textContent = error?.message || 'برنامه‌ها در دسترس نیستند.';
              plansHost.appendChild(note);
              if (summaryHost) summaryHost.textContent = error?.message || 'برنامه‌ها از سرور دریافت نشدند.';
            }
          };
          loadStudentPlans();
        } else if (nav === 'orbit' || nav === 'code') {
          subviewPanel.innerHTML = header('محیط کدنویسی') + '<div class="subview-card"><div class="subview-card-title">محیط کدنویسی متصل نیست</div><div class="subview-card-desc">موتور اجرای کد و sandbox به بک‌اند فعلی متصل نیست؛ هیچ اجرای آزمایشی یا خروجی ساختگی نمایش داده نمی‌شود.</div></div>';
        } else if (nav === 'plugins') {
          emptyState('افزونه‌ها و اتصال‌ها', 'هیچ اتصال خارجی در این بخش به حساب Madar متصل نشده است. وضعیت اتصال‌ها فقط پس از راه‌اندازی سرویس واقعی نمایش داده خواهد شد.');
        } else if (nav === 'explore') {
          subviewPanel.innerHTML = header('وضعیت سرویس‌های هوش مصنوعی') + `<div id="providerStatusList" class="subview-grid"><div class="subview-card">در حال بررسی وضعیت سرویس‌ها از بک‌اند…</div></div><div style="margin-top:12px;"><button class="connector-btn" type="button" id="refreshProviderStatusBtn">به‌روزرسانی وضعیت سرویس‌ها</button></div>`;
          const renderProviders = () => {
            const host = el('providerStatusList'); if (!host) return; const providers = window.REPLIK_MODEL_STATUS?.providers; host.replaceChildren();
            if (!Array.isArray(providers) || !providers.length) { const empty = document.createElement('div'); empty.className = 'subview-card'; empty.textContent = typeof Auth !== 'undefined' && Auth.get() ? 'هنوز وضعیت معتبری از سرور دریافت نشده است؛ دوباره بررسی کن.' : 'برای مشاهده وضعیت واقعی ارائه‌دهنده‌ها ابتدا وارد حساب شو.'; host.appendChild(empty); return; }
            providers.forEach(provider => {
              const card = document.createElement('article'); card.className = 'subview-card';
              const title = document.createElement('div'); title.className = 'subview-card-title'; title.textContent = provider.name || provider.id;
              const status = document.createElement('span'); status.className = 'status-chip'; status.textContent = modelStatusLabel(provider.status || 'unknown');
              const message = document.createElement('div'); message.className = 'subview-card-desc'; message.textContent = provider.message || 'وضعیت توضیحی از سرویس دریافت نشد.';
              const count = document.createElement('div'); count.className = 'subview-card-desc'; count.textContent = (Array.isArray(provider.models) ? provider.models.length : 0) + ' مدل گزارش‌شده توسط سرور';
              card.append(title, status, message, count); host.appendChild(card);
            });
          };
          el('refreshProviderStatusBtn')?.addEventListener('click', async () => { const button = el('refreshProviderStatusBtn'); if (button) button.disabled = true; await refreshAIModelStatus(); renderProviders(); if (button) button.disabled = false; });
          if (window.REPLIK_MODEL_STATUS) renderProviders(); else void refreshAIModelStatus().then(renderProviders);
        }
        el('backToChatBtn')?.addEventListener('click', () => switchView('chat'));
      }

      function switchView(nav) {
        state.activeNav = nav;
        document.querySelectorAll('.nav-item').forEach((n) => {
          n.classList.toggle('active', n.getAttribute('data-nav') === nav);
        });

        if (nav === 'chat') {
          subviewPanel.hidden = true;
          composerDock.hidden = false;
          const isEmpty = state.messages.length === 0;
          mainArea.classList.toggle('is-empty-chat', isEmpty);
          emptyHero.hidden = !isEmpty;
          chatThread.hidden = isEmpty;
        } else {
          mainArea.classList.remove('is-empty-chat');
          emptyHero.hidden = true;
          chatThread.hidden = true;
          composerDock.hidden = true;
          renderSubview(nav);
          subviewPanel.hidden = false;
        }
      }

      document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nav = btn.getAttribute('data-nav');
          if (nav === 'chat' && state.activeNav === 'chat' && state.messages.length > 0) {
            replikConversationId = null;
            persistLastConversation(null);
            state.messages = [];
            chatThread.innerHTML = '';
            closeArtifactPanel();
          }
          switchView(nav);
        });
      });

      document.querySelectorAll('[data-workspace-mode="cowork"]').forEach(button => {
        button.title = 'Cowork هنوز به سرویس بک‌اند متصل نشده است.';
        button.setAttribute('aria-description', 'این حالت فعلاً در دسترس نیست.');
      });
      document.addEventListener('click', event => {
        const coworkButton = event.target.closest('[data-workspace-mode="cowork"]');
        if (!coworkButton) return;
        event.preventDefault();
        event.stopPropagation();
        showToast('حالت Cowork هنوز به سرویس واقعی بک‌اند متصل نشده است.');
      }, true);

      // Right-Side Split-Screen Artifact / File Panel Controller
      const artifactPanel = el('artifactPanel');
      const artifactTitle = el('artifactTitle');
      const artifactBadge = el('artifactBadge');
      const artifactBody = el('artifactBody');
      const artifactTabPreview = el('artifactTabPreview');
      const artifactTabCode = el('artifactTabCode');
      const artifactCopyBtn = el('artifactCopyBtn');
      const artifactCloseBtn = el('artifactCloseBtn');

      function renderArtifactBody() {
        const file = fileRegistry.get(activeArtifactId);
        if (!file) return;

        artifactTabPreview.classList.toggle('active', activeArtifactTab === 'preview');
        artifactTabCode.classList.toggle('active', activeArtifactTab === 'code');

        if (activeArtifactTab === 'code') {
          const pre = document.createElement('pre');
          pre.className = 'artifact-code-view';
          pre.textContent = file.content || ('// ' + file.name + ' (' + file.meta + ')');
          artifactBody.innerHTML = '';
          artifactBody.appendChild(pre);
          return;
        }

        if (file.kind === 'image' && file.dataUrl) {
          artifactBody.innerHTML =
            '<div class="artifact-preview-frame" style="text-align:center;">' +
              '<img class="artifact-image-preview" src="' + file.dataUrl + '" alt="' + file.name.replace(/"/g, '&quot;') + '" />' +
              '<div style="margin-top:10px;font-size:12px;color:var(--text-secondary);">' + file.name.replace(/</g, '&lt;') + ' • ' + file.meta + '</div>' +
            '</div>';
        } else if (file.kind === 'html') {
          const frame = document.createElement('iframe');
          frame.className = 'artifact-preview-frame';
          frame.style.width = '100%';
          frame.style.height = '100%';
          frame.style.minHeight = '420px';
          frame.style.padding = '0';
          frame.style.border = '1px solid var(--border-subtle)';
          frame.setAttribute('sandbox', 'allow-scripts');
          const rawHtml = file.content || '';
          frame.srcdoc = /<html/i.test(rawHtml)
            ? rawHtml
            : ['<!doctype ht', 'ml><ht', 'ml><bo', 'dy style="margin:0;background:#0f1013;color:#f4f4f6;font-family:Inter,sans-serif;">', rawHtml, '</bo', 'dy></ht', 'ml>'].join('');
          artifactBody.innerHTML = '';
          artifactBody.appendChild(frame);
        } else if (file.kind === 'markdown') {
          const lines = (file.content || '').split('\n').map((ln) => {
            const safe = ln.replace(/</g, '&lt;');
            if (safe.startsWith('# ')) return '<h3 style="margin:0 0 10px;font-size:16px;">' + safe.slice(2) + '</h3>';
            if (safe.startsWith('## ')) return '<h4 style="margin:14px 0 6px;font-size:13.5px;color:#93c5fd;">' + safe.slice(3) + '</h4>';
            if (safe.startsWith('- ')) return '<div style="margin:4px 0;padding-left:10px;color:var(--text-secondary);">• ' + safe.slice(2) + '</div>';
            if (!safe.trim()) return '<div style="height:8px;"></div>';
            return '<p style="margin:0 0 8px;line-height:1.65;font-size:13px;color:var(--text-primary);">' + safe + '</p>';
          }).join('');
          artifactBody.innerHTML = '<div class="artifact-preview-frame">' + lines + '</div>';
        } else {
          const pre = document.createElement('pre');
          pre.className = 'artifact-code-view';
          pre.textContent = file.content || ('// ' + file.name);
          artifactBody.innerHTML = '';
          artifactBody.appendChild(pre);
        }
      }

      function openArtifactPanel(fileId) {
        const file = fileRegistry.get(fileId);
        if (!file) return;
        activeArtifactId = fileId;
        activeArtifactTab = file.kind === 'code' ? 'code' : 'preview';
        artifactTitle.textContent = file.name;
        artifactBadge.textContent = file.badge || 'FILE';
        artifactPanel.hidden = false;

        document.querySelectorAll('.chat-file-card').forEach((card) => {
          card.classList.toggle('active', card.getAttribute('data-file-id') === fileId);
        });
        renderArtifactBody();
      }

      function closeArtifactPanel() {
        if (!artifactPanel) return;
        artifactPanel.hidden = true;
        activeArtifactId = null;
        document.querySelectorAll('.chat-file-card.active').forEach((card) => card.classList.remove('active'));
      }

      if (artifactTabPreview) {
        artifactTabPreview.addEventListener('click', () => {
          activeArtifactTab = 'preview';
          renderArtifactBody();
        });
      }
      if (artifactTabCode) {
        artifactTabCode.addEventListener('click', () => {
          activeArtifactTab = 'code';
          renderArtifactBody();
        });
      }
      if (artifactCopyBtn) {
        artifactCopyBtn.addEventListener('click', () => {
          const file = fileRegistry.get(activeArtifactId);
          if (!file) return;
          const payload = file.content || file.name;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(payload).catch(() => {});
          }
          showToast('Copied ' + file.name);
        });
      }
      if (artifactCloseBtn) {
        artifactCloseBtn.addEventListener('click', closeArtifactPanel);
      }

      function renderFileCardsHtml(files) {
        if (!files || !files.length) return '';
        return '<div class="chat-files-row" dir="ltr">' + files.map((f) =>
          '<button class="chat-file-card" type="button" data-file-id="' + f.id + '">' +
            '<span class="chat-file-icon">' + f.icon + '</span>' +
            '<span class="chat-file-meta">' +
              '<span class="chat-file-name">' + f.name.replace(/</g, '&lt;') + '</span>' +
              '<span class="chat-file-sub">' + f.badge + ' • ' + f.meta + '</span>' +
            '</span>' +
          '</button>'
        ).join('') + '</div>';
      }

      function bindFileCards(container) {
        container.querySelectorAll('.chat-file-card').forEach((card) => {
          card.addEventListener('click', () => {
            const fid = card.getAttribute('data-file-id');
            if (activeArtifactId === fid && !artifactPanel.hidden) {
              closeArtifactPanel();
            } else {
              openArtifactPanel(fid);
            }
          });
        });
      }

      function registerExamPaperArtifacts(examPaper, answerKeyPaper) {
        const files = [];
        const addPaper = (paper, isAnswerKey) => {
          if (!paper || typeof paper.html !== 'string' || !paper.html.trim()) return;
          files.push(registerArtifactFile({
            name: paper.filename || (isAnswerKey ? 'exam-answer-key.html' : 'exam-paper.html'),
            icon: '📄',
            kind: 'html',
            badge: isAnswerKey ? 'ANSWER KEY' : 'EXAM',
            meta: isAnswerKey ? 'پاسخ‌نامه آزمون' : 'برگه آزمون',
            content: paper.html
          }));
        };
        addPaper(examPaper, false);
        addPaper(answerKeyPaper, true);
        return files;
      }

      // Composer input & send
      composerInput.addEventListener('input', () => {
        composerInput.style.height = 'auto';
        composerInput.style.height = Math.min(composerInput.scrollHeight, 140) + 'px';
        syncComposerPrimaryAction();
      });
      syncComposerPrimaryAction();

      const replikAvatarHtml = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="REPLIK AI"><mask id="replik-robot-face" maskUnits="userSpaceOnUse" x="0" y="0" width="28" height="28"><rect width="28" height="28" fill="#fff" stroke="none"/><path d="M6.22 11.94L7.78 13.51L6.14 15.07M8.36 15.32L10.83 15.4" stroke="#000" stroke-width="1.35"/></mask><path d="M19.06 22.36C17.29 24.71 15.03 27.42 12.19 27.42C9.59 27.42 7.7 25.12 5.56 21.91C3.5 18.78 2.43 16.8 2.43 13.92C2.43 10.71 3.83 7.82 6.71 6.18C8.36 5.23 10.17 4.82 12.19 4.82C13.67 4.82 14.82 5.11 15.77 5.68"/><path d="M22.52 15.73C22.44 17.05 21.95 18.04 21.12 18.78"/><path d="M14.86 6.3L24.5 0.49C25.65 -0.16 26.89 0.66 26.23 1.81L21.29 9.64L17.99 9.64Z"/><path d="M19.48 7.82L23.18 3.54"/><path d="M4.41 7.99L4.82 6.18L9.18 0.91C9.84 0.16 10.91 0.66 10.83 1.65L10.42 4.9"/><path d="M19.89 12.02L24.17 9.76C25.08 9.35 25.82 9.96 25.49 10.95L25.16 11.61L21.62 16.22C21.12 16.88 20.34 17.05 19.81 16.59L18.82 15.73C18.53 15.4 18.53 15.07 18.61 14.74L19.23 12.68C19.35 12.35 19.56 12.19 19.89 12.02Z"/><path d="M18.41 20.09L19.48 18.98C19.97 18.49 20.63 18.49 21 19.02L22.32 21.12L23.26 24.42C23.47 25.32 22.61 25.82 21.91 25.36L21.08 24.79L18.32 21.86C17.91 21.41 17.91 20.59 18.41 20.09Z"/><path d="M4.16 19.76L3.01 23.39C2.72 24.17 3.54 24.71 4.2 24.17L5.81 22.15"/><path d="M2.76 11.74C1.77 11.74 1.32 12.23 1.24 13.09L1.15 14.41C1.15 15.15 1.81 15.56 2.59 15.52"/><path d="M3.25 17.38C4.65 19.52 6.38 20.14 8.24 20.14C10.58 20.01 14.78 18.36 17.34 16.31"/><path d="M4.82 10.79C4.98 10.13 5.56 9.8 6.18 10.01L7.95 10.71C8.52 10.91 8.94 10.87 9.43 10.66L12.35 9.51C12.97 9.26 13.51 9.39 14 9.72L14.86 10.34C15.36 10.75 15.52 11.24 15.44 11.78L14.99 14.41C14.86 15.15 14.54 15.56 13.92 15.85L9.55 17.62C8.36 18.08 7.49 18.04 6.67 17.62L5.52 16.64C4.94 16.1 4.61 15.32 4.65 14.41Z" fill="currentColor" mask="url(#replik-robot-face)"/></svg>';

      const msgActionsHtml =
        '<div class="msg-actions" dir="ltr">' +
          '<button class="msg-action-btn" type="button" data-msg-act="copy" title="Copy" aria-label="Copy response">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
          '</button>' +
          '<button class="msg-action-btn" type="button" data-msg-act="like" title="Good response" aria-label="Good response">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>' +
          '</button>' +
          '<button class="msg-action-btn" type="button" data-msg-act="dislike" title="Bad response" aria-label="Bad response">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path></svg>' +
          '</button>' +
          '<button class="msg-action-btn" type="button" data-msg-act="regen" title="Regenerate" aria-label="Regenerate response">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>' +
          '</button>' +
        '</div>';

      function bindMsgActions(bodyEl, replyText, origPrompt, origAtts) {
        const copyBtn = bodyEl.querySelector('[data-msg-act="copy"]');
        const likeBtn = bodyEl.querySelector('[data-msg-act="like"]');
        const dislikeBtn = bodyEl.querySelector('[data-msg-act="dislike"]');
        const regenBtn = bodyEl.querySelector('[data-msg-act="regen"]');
        const speakBtn = bodyEl.querySelector('[data-msg-act="speak"]');
        if (speakBtn) speakBtn.addEventListener('click', () => {
          const utterance = new SpeechSynthesisUtterance(replyText || bodyEl.querySelector('.msg-reply-text')?.textContent || '');
          utterance.lang = /[\\u0600-\\u06FF]/.test(utterance.text) ? 'fa-IR' : 'en-US';
          window.speechSynthesis?.cancel();
          window.speechSynthesis?.speak(utterance);
        });
        if (copyBtn) {
          copyBtn.addEventListener('click', () => {
            const plain = bodyEl.querySelector('.msg-reply-text')?.textContent || '';
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(plain).catch(() => {});
            }
            showToast('Copied to clipboard');
          });
        }
        if (likeBtn && dislikeBtn) {
          likeBtn.addEventListener('click', () => {
            likeBtn.classList.toggle('active');
            dislikeBtn.classList.remove('active');
          });
          dislikeBtn.addEventListener('click', () => {
            dislikeBtn.classList.toggle('active');
            likeBtn.classList.remove('active');
          });
        }
        if (regenBtn) {
          regenBtn.addEventListener('click', () => {
            composerInput.value = origPrompt || '';
            composerInput.dispatchEvent(new Event('input'));
            sendMessage();
          });
        }
      }

      let replikConversationId = null;
      let replikConversationAttachmentId = null;
      const REPLIK_LAST_CONVERSATION_KEY = 'replik-desktop-last-conversation-v1';
      const REPLIK_NEW_CHAT_SENTINEL = '__new__';
      let historyRestoreAttempted = false;
      function persistLastConversation(id) {
        try {
          localStorage.setItem(REPLIK_LAST_CONVERSATION_KEY, id ? String(id) : REPLIK_NEW_CHAT_SENTINEL);
        } catch (error) {
          console.warn('REPLIK could not persist the active conversation ID:', error);
        }
      }
      function readLastConversation() {
        try { return localStorage.getItem(REPLIK_LAST_CONVERSATION_KEY); }
        catch (_) { return null; }
      }
      let replikBusy = false;
      let orbitBrowserContext = "";
      const replikApi = () => {
        if (typeof API_BASE_URL === 'undefined' || typeof Auth === 'undefined' || !Auth.get()) {
          showToast('برای استفاده از چت ابتدا وارد حساب REPLIK شو.');
          if (typeof Auth === 'undefined' || !Auth.get()) location.href = '/Madar-F/auth.html';
          throw new Error('ورود به حساب لازم است.');
        }
        return API_BASE_URL;
      };
      function renderReplikMessage(role, text, meta = {}) {
        const node = document.createElement('div');
        const isUser = role === 'user';
        node.className = isUser ? 'msg-user' : 'msg-assistant';
        const content = document.createElement('div');
        content.className = isUser ? 'msg-user-text' : 'msg-reply-text';
        content.style.whiteSpace = 'pre-wrap';
        content.textContent = text;
        content.dir = /[\\u0600-\\u06FF]/.test(text) ? 'rtl' : 'auto';
        if (isUser) {
          const group = document.createElement('div');
          group.className = 'msg-user-group';
          node.appendChild(content);
          const actions = document.createElement('div');
          actions.className = 'msg-actions';
          actions.dir = 'ltr';
          actions.innerHTML = '<button class="msg-action-btn" type="button" data-msg-act="copy-user" title="Copy message" aria-label="Copy message"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>';
          actions.querySelector('[data-msg-act="copy-user"]').addEventListener('click', () => navigator.clipboard?.writeText(text).then(() => showToast('Copied to clipboard')).catch(() => showToast('Clipboard unavailable')));
          group.append(node, actions);
          chatThread.appendChild(group);
        } else {
          const avatar = document.createElement('div');
          avatar.className = 'msg-avatar';
          avatar.innerHTML = replikAvatarHtml;
          const body = document.createElement('div');
          body.className = 'msg-body';
          body.appendChild(content);
          if (Array.isArray(meta.files) && meta.files.length) {
            body.insertAdjacentHTML('beforeend', renderFileCardsHtml(meta.files));
          }
          body.insertAdjacentHTML('beforeend', msgActionsHtml.replace('</div>', '<button class="msg-action-btn" type="button" data-msg-act="speak" title="Read aloud" aria-label="Read response aloud"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button></div>'));
          bindFileCards(body);
          node.append(avatar, body);
          bindMsgActions(body, text, meta.prompt || state.messages.filter(m => m.role === 'user').at(-1)?.text || '', meta.attachments || []);
          chatThread.appendChild(node);
        }
        scrollChatToBottom();
      }
      let activeRecentMenu = null;
      function closeRecentMenu() {
        if (activeRecentMenu) {
          activeRecentMenu.remove();
          activeRecentMenu = null;
        }
      }
      async function refreshReplikRecents() {
        if (typeof Auth === 'undefined' || !Auth.get()) return [];
        try {
          const response = await fetch(replikApi() + '/ai/conversations', { headers: Auth.headers(), cache: 'no-store' });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !Array.isArray(data.conversations)) throw new Error(data.message || 'دریافت تاریخچه گفتگوها ناموفق بود.');
          renderReplikRecents(data.conversations);
          return data.conversations;
        } catch (error) {
          console.warn('REPLIK conversation refresh failed:', error);
          showToast(error?.message || 'به‌روزرسانی گفتگوها انجام نشد.');
          return [];
        }
      }
      async function applyConversationAction(action, item) {
        const id = String(item._id || item.id || '');
        if (!id) return;
        const base = replikApi();
        let response;
        if (action === 'rename') {
          const title = window.prompt('نام جدید گفتگو را وارد کن:', item.title || '');
          if (title === null) return;
          if (!title.trim()) { showToast('نام گفتگو نمی‌تواند خالی باشد.'); return; }
          response = await fetch(base + '/ai/conversations/' + encodeURIComponent(id) + '/title', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...Auth.headers() },
            body: JSON.stringify({ title: title.trim().slice(0, 80) })
          });
        } else if (action === 'pin') {
          response = await fetch(base + '/ai/conversations/' + encodeURIComponent(id) + '/pin', {
            method: 'POST', headers: Auth.headers()
          });
        } else if (action === 'delete') {
          if (item.isAdvisor) { showToast('گفتگوی مشاور قابل حذف نیست.'); return; }
          if (!window.confirm('این گفتگو از حساب کاربری حذف شود؟')) return;
          response = await fetch(base + '/ai/conversations/' + encodeURIComponent(id), {
            method: 'DELETE', headers: Auth.headers()
          });
        } else return;
        const data = await response.json().catch(() => ({}));
        if (!response.ok || data.ok === false) throw new Error(data.message || 'عملیات گفتگو انجام نشد.');
        if (action === 'delete' && String(replikConversationId || '') === id) {
          replikConversationId = null;
          replikConversationAttachmentId = null;
          persistLastConversation(REPLIK_NEW_CHAT_SENTINEL);
          state.messages = [];
          chatThread.replaceChildren();
          mainArea.classList.add('is-empty-chat');
          emptyHero.hidden = false;
          chatThread.hidden = true;
          closeArtifactPanel();
          switchView('chat');
        }
        await refreshReplikRecents();
        showToast(action === 'rename' ? 'نام گفتگو به‌روزرسانی شد.' : action === 'pin' ? (data.isPinned ? 'گفتگو سنجاق شد.' : 'سنجاق گفتگو برداشته شد.') : 'گفتگو حذف شد.');
      }
      function openRecentMenu(item, anchor) {
        closeRecentMenu();
        const menu = document.createElement('div');
        menu.className = 'recent-ctx-menu';
        menu.setAttribute('role', 'menu');
        const actions = [
          { id: 'rename', label: 'تغییر نام' },
          { id: 'pin', label: item.isPinned ? 'برداشتن سنجاق' : 'سنجاق گفتگو' },
          ...(!item.isAdvisor ? [{ id: 'delete', label: 'حذف گفتگو', danger: true }] : [])
        ];
        actions.forEach(action => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'recent-ctx-item' + (action.danger ? ' danger' : '');
          button.textContent = action.label;
          button.addEventListener('click', async () => {
            closeRecentMenu();
            try { await applyConversationAction(action.id, item); }
            catch (error) { showToast(error?.message || 'عملیات گفتگو انجام نشد.'); }
          });
          menu.appendChild(button);
        });
        menu.addEventListener('click', event => event.stopPropagation());
        document.body.appendChild(menu);
        const rect = anchor.getBoundingClientRect();
        const menuWidth = Math.max(172, menu.offsetWidth || 172);
        const menuHeight = menu.offsetHeight || 120;
        menu.style.left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth)) + 'px';
        menu.style.top = Math.max(8, Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 4)) + 'px';
        activeRecentMenu = menu;
        const outsideHandler = event => {
          if (!menu.contains(event.target) && !anchor.contains(event.target)) {
            closeRecentMenu();
            document.removeEventListener('pointerdown', outsideHandler);
          }
        };
        setTimeout(() => document.addEventListener('pointerdown', outsideHandler), 0);
      }
      function renderReplikRecents(items) {
        state.chatRecords = (Array.isArray(items) ? items : []).slice().sort((a, b) => {
          if (Boolean(a.isAdvisor) !== Boolean(b.isAdvisor)) return a.isAdvisor ? 1 : -1;
          if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
          return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
        });
        state.recents = state.chatRecords.map(item => item.title || 'گفتگوی جدید');
        const host = el('recentsList');
        if (!host) return;
        host.replaceChildren();
        if (!state.chatRecords.length) {
          const empty = document.createElement('div');
          empty.className = 'empty-muted';
          empty.textContent = 'هنوز گفتگویی در حساب ذخیره نشده است.';
          host.appendChild(empty);
          return;
        }
        state.chatRecords.forEach(item => {
          const conversationId = item._id || item.id;
          if (!conversationId) return;
          const row = document.createElement('div');
          row.className = 'recent-row' + (item.isPinned ? ' is-starred' : '');
          const button = document.createElement('button');
          button.className = 'recent-item';
          button.type = 'button';
          button.title = item.title || 'گفتگوی جدید';
          button.textContent = item.title || 'گفتگوی جدید';
          button.addEventListener('click', () => loadReplikConversation(conversationId));
          const more = document.createElement('button');
          more.className = 'recent-more-btn';
          more.type = 'button';
          more.title = 'گزینه‌های گفتگو';
          more.setAttribute('aria-label', 'گزینه‌های گفتگو');
          more.textContent = '⋯';
          more.addEventListener('click', event => {
            event.stopPropagation();
            openRecentMenu(item, more);
          });
          row.append(button, more);
          host.appendChild(row);
        });
      }
      let historyLoadInFlight = false;
      let historyAuthWaitAttempts = 0;
      let historyRetryAttempts = 0;
      let historyRetryTimer = null;
      function scheduleReplikHistoryRetry() {
        if (historyRetryTimer || historyRestoreAttempted) return;
        if (historyRetryAttempts >= 36) {
          showToast('بارگذاری تاریخچه فعلاً انجام نشد؛ اتصال سرور را بررسی کن.');
          return;
        }
        historyRetryAttempts += 1;
        // Retry transient failures (including a sleeping Render instance) without
        // requiring the user to send a message or start another conversation.
        historyRetryTimer = setTimeout(() => {
          historyRetryTimer = null;
          void loadReplikHistory();
        }, 2500);
      }
      async function loadReplikHistory() {
        // Auth is loaded before this runtime, but allow a short wait if its
        // token is populated asynchronously by the login flow.
        if (typeof Auth === 'undefined' || typeof Auth.get !== 'function' || !Auth.get()) {
          if (historyAuthWaitAttempts < 120) {
            historyAuthWaitAttempts += 1;
            setTimeout(() => { void loadReplikHistory(); }, 250);
          } else {
            scheduleReplikHistoryRetry();
          }
          return;
        }
        if (historyLoadInFlight || historyRestoreAttempted) return;
        historyLoadInFlight = true;
        try {
          const base = replikApi();
          const response = await fetch(base + '/ai/conversations', {
            headers: Auth.headers(),
            cache: 'no-store'
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.message || 'بارگذاری تاریخچه گفتگوها ناموفق بود.');
          const conversations = Array.isArray(data.conversations) ? data.conversations : [];
          renderReplikRecents(conversations);

          // Restore the last opened thread after authentication. A deliberate
          // "New chat" choice is persisted as a sentinel so it stays empty.
          const savedId = readLastConversation();
          if (savedId === REPLIK_NEW_CHAT_SENTINEL) {
            historyRestoreAttempted = true;
            historyRetryAttempts = 0;
          } else {
            let restored = false;
            // Respect an explicitly selected conversation when it still exists.
            const savedRecord = savedId
              ? conversations.find(item => String(item._id || item.id || '') === String(savedId))
              : null;
            const hasUserChats = conversations.some(item => !item.isAdvisor);
            if (savedRecord && (!savedRecord.isAdvisor || !hasUserChats) && (savedRecord._id || savedRecord.id)) {
              restored = await loadReplikConversation(savedRecord._id || savedRecord.id, { silent: true });
            }
            if (!restored && conversations.length) {
              // The API puts pinned chats first; the advisor chat is pinned and
              // often empty. Restore the newest normal user conversation instead.
              const latestUserChat = conversations
                .filter(item => !item.isAdvisor)
                .slice()
                .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))[0];
              const fallback = latestUserChat || conversations[0];
              const latestId = fallback && (fallback._id || fallback.id);
              if (latestId) restored = await loadReplikConversation(latestId, { silent: true });
            }
            if (restored || (!savedId && !conversations.length)) {
              historyRestoreAttempted = true;
              historyRetryAttempts = 0;
              if (!savedId && !conversations.length) persistLastConversation(null);
            } else {
              // The list endpoint may recover before the conversation endpoint.
              // Keep retrying both so a transient detail-request failure cannot
              // leave the user on an empty page until their next message.
              scheduleReplikHistoryRetry();
            }
          }
        } catch (error) {
          console.warn('REPLIK initial conversation history load failed; will retry:', error);
          scheduleReplikHistoryRetry();
        } finally {
          historyLoadInFlight = false;
        }
      }
      async function loadReplikConversation(id, options = {}) {
        if (replikBusy) return false;
        try {
          const base = replikApi();
          const response = await fetch(base + '/ai/conversations/' + encodeURIComponent(id), { headers: Auth.headers(), cache: 'no-store' });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.conversation) throw new Error(data.message || 'بازکردن گفتگو ناموفق بود.');
          replikConversationId = id;
          replikConversationAttachmentId = (data.conversation.documents || []).map(item => item.attachmentId).filter(Boolean).at(-1) || null;
          persistLastConversation(id);
          state.messages = [];
          chatThread.replaceChildren();
          (data.conversation.messages || []).forEach(message => {
            const role = message.role === 'user' ? 'user' : 'assistant';
            const content = message.content || '';
            const displayContent = role === 'user' && message.attachment?.fileName ? content + '\\n📎 ' + message.attachment.fileName : content;
            const historyFiles = role === 'assistant'
              ? registerExamPaperArtifacts(message.examPaper, message.answerKeyPaper)
              : [];
            renderReplikMessage(role, displayContent, { files: historyFiles });
            state.messages.push({ role, text: displayContent });
          });
          mainArea.classList.remove('is-empty-chat');
          emptyHero.hidden = true;
          chatThread.hidden = false;
          switchView('chat');
          if (!options.silent) showToast('گفتگو بارگذاری شد.');
          return true;
        } catch (error) {
          if (!options.silent) showToast(error.message || 'بارگذاری گفتگو انجام نشد.');
          return false;
        }
      }
      // Screen sharing stays local until a chat message is sent. Only one still frame is uploaded per message.
      let orbitScreenStream = null;
      let orbitScreenCaptureSurface = null;
      let orbitScreenStopping = false;
      function stopOrbitScreenPreview() {
        const stream = orbitScreenStream;
        orbitScreenStream = null;
        orbitScreenCaptureSurface = null;
        const video = el('orbitScreenPreviewVideo');
        if (video) { video.pause(); video.srcObject = null; video.hidden = true; }
        const status = el('orbitScreenPreviewStatus');
        if (status) status.textContent = 'Screen preview off';
        const button = el('orbitScreenPreviewBtn');
        if (button) button.textContent = 'Share full monitor';
        const pointerTest = el('orbitTestPointerBtn');
        if (pointerTest) pointerTest.disabled = true;
        if (orbitLiveCallActive && orbitLiveSetupReady && replikScreenShareStream) startOrbitLiveScreenFrames();
        else stopOrbitLiveScreenFrames();
        if (stream) stream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
        const api = window.REPLIK_ORBIT;
        if (api && !orbitScreenStopping) {
          orbitScreenStopping = true;
          return Promise.resolve()
            .then(() => api.setPermission('pointer_control', false))
            .catch(error => { console.warn('ORBIT pointer permission revoke after screen-share stop failed:', error); })
            .then(() => api.setPermission('screen_preview', false))
            .catch(error => { console.warn('ORBIT screen-preview permission revoke failed:', error); })
            .finally(() => { orbitScreenStopping = false; });
        }
        return Promise.resolve();
      }
      async function captureOrbitScreenFrame() {
        const video = el('orbitScreenPreviewVideo');
        if (!orbitScreenStream || !video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return null;
        const scale = Math.min(1, 1280 / video.videoWidth, 720 / video.videoHeight);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) return null;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.65);
      }

      async function runOrbitChatCommand(rawCommand) {
        const match = rawCommand.trim().match(/^\/orbit(?:\s+(.*))?$/i);
        if (!match) return null;
        const command = (match[1] || 'help').trim().toLowerCase();
        const api = window.REPLIK_ORBIT;
        if (!api) return 'فرمان‌های ORBIT فقط در نسخه دسکتاپ REPLIK در دسترس هستند.';
        if (command === 'help') return 'فرمان‌های ORBIT: /orbit status ، /orbit start ، /orbit apps on ، /orbit apps off ، /orbit open chrome|telegram|notepad|calculator|explorer|paint ، /orbit search عبارت ، /orbit url https://… ، /orbit browser start ، /orbit browser tabs ، /orbit browser inspect <tabId> ، /orbit browser go <tabId> <url> ، /orbit browser fill <tabId> <index> <text> ، /orbit pointer on/off ، /orbit stop';
        if (command === 'status') {
          const s = await api.getStatus();
          return [
            'وضعیت ORBIT:',
            'نشست: ' + (s.session_active ? 'فعال' : 'غیرفعال'),
            'اجرای برنامه‌ها: ' + (s.app_control ? 'فعال' : 'خاموش'),
            'کنترل مرورگر: ' + (s.browser_control ? 'فعال' : 'خاموش'),
            'کنترل موس: ' + (s.pointer_control ? (s.pointer_owner === 'user' ? 'مجاز، در اختیار کاربر' : 'مجاز، در اختیار ORBIT') : 'خاموش'),
            'پیش‌نمایش صفحه: ' + (s.screen_preview ? 'فعال' : 'خاموش'),
            'توقف اضطراری: /orbit stop'
          ].join('\n');
        }
        if (command === 'start') {
          const s = await api.startSession();
          return s.session_active ? 'نشست ORBIT فعال شد. هیچ دسترسی‌ای به‌صورت خودکار روشن نشده است.' : 'نشست ORBIT فعال نشد.';
        }
        if (command === 'apps off') {
          await api.setPermission('app_control', false);
          return 'مجوز اجرای برنامه‌ها لغو شد.';
        }
        if (command === 'apps on') {
          const s = await api.getStatus();
          if (!s.session_active) return 'ابتدا /orbit start را اجرا کن.';
          if (!window.confirm('اجازه می‌دهی ORBIT برنامه‌های مجاز ویندوز و نشانی‌های وب را باز کند؟')) return 'فعال‌سازی اجرای برنامه‌ها لغو شد.';
          await api.setPermission('app_control', true);
          return 'مجوز اجرای برنامه‌ها فعال شد.';
        }
        if (command.startsWith('open ')) {
          const appId = command.slice(5).trim();
          if (!['chrome','google','telegram','notepad','calculator','calc','explorer','paint','mspaint'].includes(appId)) return 'نام برنامه در فهرست مجاز نیست.';
          await api.openApp(appId);
          return 'درخواست بازکردن برنامه ارسال شد: ' + appId;
        }
        if (command.startsWith('search ')) {
          const query = rawCommand.trim().replace(/^\/orbit\s+/i, '').slice(7).trim();
          if (!query) return 'عبارت جست‌وجو را بعد از search بنویس.';
          await api.googleSearch(query);
          return 'جست‌وجوی گوگل باز شد: ' + query;
        }
        if (command.startsWith('url ')) {
          const url = rawCommand.trim().replace(/^\/orbit\s+/i, '').slice(4).trim();
          await api.openUrl(url);
          return 'درخواست بازکردن نشانی ارسال شد.';
        }
        if (command === 'browser start') {
          const s = await api.getStatus();
          if (!s.session_active || !s.browser_control) return 'ابتدا نشست را فعال و مجوز مستقل کنترل مرورگر را از تنظیمات ORBIT روشن کن.';
          await api.startBrowser();
          return 'Chrome اختصاصی ORBIT آماده شد. این مرورگر از پروفایل جداگانه استفاده می‌کند.';
        }
        if (command === 'browser tabs') {
          const tabs = await api.browserTabs();
          return 'تب‌های Chrome:\n' + JSON.stringify(tabs, null, 2);
        }
        if (command.startsWith('browser inspect ')) {
          const tabId = rawCommand.trim().split(/\s+/)[3];
          if (!tabId) return 'شناسه تب را وارد کن: /orbit browser inspect <tabId>';
          const controls = await api.browserInspect(tabId);
          return 'عناصر قابل‌مشاهده صفحه (حداکثر ۶۰ مورد):\n' + JSON.stringify(controls, null, 2);
        }
        if (command.startsWith('browser go ')) {
          const parts = rawCommand.trim().split(/\s+/);
          if (parts.length < 5) return 'نشانی را کامل وارد کن: /orbit browser go <tabId> <https://...>';
          await api.browserNavigate(parts[3], parts.slice(4).join(' '));
          return 'درخواست جابه‌جایی تب به نشانی داده شد.';
        }
        if (command.startsWith('browser fill ')) {
          const parts = rawCommand.trim().split(/\s+/);
          if (parts.length < 6) return 'متن را کامل وارد کن: /orbit browser fill <tabId> <index> <text>';
          const index = Number(parts[4]);
          if (!Number.isInteger(index)) return 'شماره کادر باید عدد صحیح باشد.';
          const result = await api.browserFillTextbox(parts[3], index, parts.slice(5).join(' '));
          if (!result?.ok) return 'کادر متنی پیدا نشد یا قابل ویرایش نبود: ' + JSON.stringify(result);
          return 'متن در کادر وارد شد؛ هیچ دکمه‌ای فشرده و هیچ پیامی ارسال نشد.';
        }
        if (command === 'pointer off') {
          await api.setPermission('pointer_control', false);
          return 'مجوز کنترل موس لغو شد.';
        }
        if (command === 'pointer on') {
          const s = await api.getStatus();
          if (!s.session_active) return 'ابتدا /orbit start را اجرا کن.';
          if (!window.confirm('اجازه می‌دهی ORBIT نشانگر موس را کنترل کند؟ هر حرکت انسانی فوراً کنترل را به تو برمی‌گرداند.')) {
            return 'فعال‌سازی کنترل موس لغو شد.';
          }
          await api.setPermission('pointer_control', true);
          return 'مجوز کنترل موس فعال شد. هر زمان موس را حرکت بدهی، کنترل فوراً به تو واگذار می‌شود.';
        }
        if (command === 'stop') {
          orbitBrowserContext = '';
          stopOrbitScreenPreview();
          await api.stopAll();
          return 'توقف اضطراری انجام شد؛ نشست و همه مجوزهای ORBIT خاموش شدند.';
        }
        return 'فرمان ناشناخته است. برای راهنما /orbit help را بفرست.';
      }

      function renderOrbitActionProposal(proposal) {
        if (!proposal || !['move_pointer', 'click_primary', 'open_app', 'google_search', 'open_url', 'browser_start', 'browser_list_tabs', 'browser_navigate', 'browser_inspect', 'browser_fill_textbox', 'browser_click_control'].includes(proposal.action)) return;
        const card = document.createElement('section');
        card.className = 'msg-assistant';
        card.style.cssText = 'margin:12px 0;padding:14px;border:1px solid var(--border-color,rgba(255,255,255,.16));border-radius:12px;background:var(--surface-secondary,rgba(255,255,255,.04));';
        const title = document.createElement('strong');
        title.textContent = 'پیشنهاد اقدام ORBIT · نیازمند بررسی';
        const action = document.createElement('p');
        const actionLabels = {
          move_pointer: 'حرکت نشانگر به مختصات نسبی تصویر (۰ تا ۱۰۰۰): ' + proposal.x + '، ' + proposal.y,
          click_primary: 'حرکت به هدف و کلیک اصلی: ' + proposal.target + ' · مختصات: ' + proposal.x + '، ' + proposal.y,
          open_app: 'بازکردن برنامه: ' + proposal.app_id,
          google_search: 'جست‌وجوی گوگل: ' + proposal.query,
          open_url: 'بازکردن نشانی: ' + proposal.url,
          browser_start: 'راه‌اندازی Chrome اختصاصی ORBIT',
          browser_list_tabs: 'دریافت فهرست تب‌های Chrome',
          browser_navigate: 'رفتن به نشانی در تب ' + proposal.target_id + ': ' + proposal.url,
          browser_inspect: 'بررسی عناصر قابل‌مشاهده تب ' + proposal.target_id,
          browser_fill_textbox: 'واردکردن متن در کادر ' + proposal.index + ' از تب ' + proposal.target_id + ': ' + proposal.text,
          browser_click_control: 'کلیک روی دکمه «' + proposal.label + '» در تب ' + proposal.target_id
        };
        action.textContent = actionLabels[proposal.action];
        const target = document.createElement('p');
        target.textContent = proposal.target ? 'هدف: ' + proposal.target : '';
        const reason = document.createElement('p');
        reason.textContent = 'دلیل: ' + proposal.reason;
        const confirmation = document.createElement('p');
        confirmation.textContent = proposal.confirmation ? 'خلاصه اقدام برای تأیید نهایی: ' + proposal.confirmation : '';
        confirmation.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;font-weight:600;';
        const note = document.createElement('p');
        note.textContent = 'این فقط پیشنهاد است و هنوز اجرا نشده. برای اجرای آن باید خودت تأیید کنی.';
        note.style.opacity = '.75';
        const timeline = document.createElement('ol');
        timeline.setAttribute('aria-label', 'گزارش مراحل اجرای ORBIT');
        timeline.style.cssText = 'display:grid;gap:6px;margin:10px 0 0;padding:0;list-style:none;font-size:12px;line-height:1.6;';
        function recordActionEvent(kind, detail) {
          const labels = { step: 'مرحله', confirm: 'تأیید', done: 'تکمیل', failed: 'ناموفق', cancelled: 'لغو' };
          const marks = { step: '•', confirm: '✓', done: '✓', failed: '!', cancelled: '–' };
          const item = document.createElement('li');
          item.dataset.event = kind;
          item.style.cssText = 'padding:5px 8px;border-radius:7px;background:var(--surface-primary,rgba(255,255,255,.035));overflow-wrap:anywhere;';
          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          item.textContent = marks[kind] + ' ' + time + ' · ' + labels[kind] + ': ' + detail;
          if (kind === 'done' || kind === 'confirm') item.style.color = 'var(--success,#34d399)';
          else if (kind === 'failed') item.style.color = 'var(--danger,#f87171)';
          timeline.appendChild(item);
          timeline.scrollTop = timeline.scrollHeight;
        }
        recordActionEvent('step', 'پیشنهاد از مدل دریافت شد؛ منتظر تأیید صریح کاربر است.');
        card.append(title, action);
        if (target.textContent) card.appendChild(target);
        card.append(reason);
        if (confirmation.textContent) card.appendChild(confirmation);
        card.append(note, timeline);
        if (['move_pointer', 'click_primary', 'open_app', 'google_search', 'open_url', 'browser_start', 'browser_list_tabs', 'browser_navigate', 'browser_inspect', 'browser_fill_textbox', 'browser_click_control'].includes(proposal.action)) {
          const controls = document.createElement('div');
          controls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;';
          const approve = document.createElement('button');
          approve.type = 'button';
          approve.className = 'connector-btn';
          approve.textContent = 'تأیید و اجرا';
          const reject = document.createElement('button');
          reject.type = 'button';
          reject.className = 'connector-btn';
          reject.textContent = 'رد پیشنهاد';
          approve.addEventListener('click', async () => {
            approve.disabled = true;
            reject.disabled = true;
            recordActionEvent('step', 'کاربر اجرای پیشنهاد را انتخاب کرد؛ دسترسی‌ها در حال بررسی هستند.');
            try {
              const api = window.REPLIK_ORBIT;
              const status = await api.getStatus();
              const isBrowserAction = proposal.action.startsWith('browser_');
              const isPointerAction = proposal.action === 'move_pointer' || proposal.action === 'click_primary';
              if (!status.session_active || (isPointerAction ? (!status.pointer_control || !status.screen_preview) : (isBrowserAction ? !status.browser_control : !status.app_control))) throw new Error(isPointerAction ? 'نشست، مجوز موس یا پیش‌نمایش صفحه فعال نیست. ابتدا صفحه کامل نمایشگر را به اشتراک بگذار.' : isBrowserAction ? 'نشست یا مجوز مستقل کنترل مرورگر فعال نیست.' : 'نشست یا مجوز اجرای برنامه‌ها فعال نیست.');
              const approvalText = [action.textContent, reason.textContent, confirmation.textContent].filter(Boolean).join('\n');
              if (!window.confirm('این اقدام را با جزئیات زیر اجرا کنم؟\n\n' + approvalText)) throw new Error('اجرای پیشنهاد لغو شد.');
              recordActionEvent('confirm', 'تأیید نهایی کاربر ثبت شد.');
              let result = null;
              if (isPointerAction) {
                // The approval button and confirmation dialog are physical user
                // input, so the native hook deliberately hands the pointer to
                // the user. Wait for the configured idle hand-back instead of
                // rejecting every approved pointer action immediately.
                const handBackDeadline = Date.now() + 7000;
                recordActionEvent('step', 'در انتظار واگذاری دوباره کنترل موس؛ حرکت و کلیدهای کاربر اولویت دارند.');
                window.REPLIK_ORBIT_HUD?.('پس از تأیید، موس را رها کن تا کنترل به ORBIT برگردد.');
                let pointerStatus = await api.getStatus();
                while (pointerStatus.session_active && pointerStatus.pointer_control && pointerStatus.pointer_owner !== 'orbit' && Date.now() < handBackDeadline) {
                  await new Promise(resolve => setTimeout(resolve, 120));
                  pointerStatus = await api.getStatus();
                }
                if (!pointerStatus.session_active || !pointerStatus.pointer_control || pointerStatus.pointer_owner !== 'orbit') {
                  throw new Error('کنترل موس هنوز در اختیار کاربر است. پس از تأیید، موس و صفحه‌کلید را حدود دو ثانیه رها کن و دوباره تلاش کن.');
                }
                recordActionEvent('step', 'کنترل موس با رعایت اولویت ورودی کاربر به ORBIT برگشت.');
                if (!Number.isInteger(proposal.x) || !Number.isInteger(proposal.y) || proposal.x < 0 || proposal.x > 1000 || proposal.y < 0 || proposal.y > 1000) throw new Error('مختصات هدف معتبر نیست؛ مدل باید x و y عدد صحیح بین ۰ تا ۱۰۰۰ ارائه کند.');
                if (!orbitScreenStream || orbitScreenCaptureSurface !== 'monitor') throw new Error('برای کنترل نشانگر، پیش‌نمایش یک نمایشگر کامل را از تنظیمات ORBIT فعال کن؛ ضبط پنجره یا تب پشتیبانی نمی‌شود.');
                const video = el('orbitScreenPreviewVideo');
                if (!video || !video.videoWidth || !video.videoHeight) throw new Error('فریم زنده نمایشگر آماده نیست.');
                const bounds = await api.getScreenBounds();
                if (bounds.monitor_count !== 1) throw new Error('حرکت نشانگر نسبی فعلاً فقط با یک نمایشگر فعال پشتیبانی می‌شود.');
                const screenAspect = bounds.width / bounds.height;
                const captureAspect = video.videoWidth / video.videoHeight;
                if (!Number.isFinite(screenAspect) || Math.abs(screenAspect - captureAspect) > 0.02) throw new Error('ابعاد تصویر انتخاب‌شده با نمایشگر اصلی تطبیق ندارد؛ برای جلوگیری از کلیک اشتباه، عملیات متوقف شد.');
                recordActionEvent('step', 'نشانگر در حال حرکت به مختصات هدف است.');
                await api.movePointerRelative(proposal.x, proposal.y);
                recordActionEvent('step', 'نشانگر به مختصات هدف رسید.');
                if (proposal.action === 'click_primary') {
                  if (typeof proposal.target !== 'string' || !proposal.target.trim() || typeof proposal.confirmation !== 'string' || proposal.confirmation.trim().length < 8) throw new Error('کلیک بدون عنوان هدف و خلاصهٔ تأیید معتبر مجاز نیست.');
                  const latest = await api.getStatus();
                  if (!latest.session_active || !latest.pointer_control || latest.pointer_owner !== 'orbit') throw new Error('کنترل موس در حین آماده‌سازی به کاربر واگذار شد؛ کلیک لغو شد.');
                  recordActionEvent('step', 'در حال ارسال کلیک اصلی روی هدف تأییدشده است.');
                  await api.clickPrimary();
                  result = { moved_to: { x: proposal.x, y: proposal.y }, clicked: proposal.target, confirmation_required: proposal.confirmation };
                  recordActionEvent('step', 'کلیک اصلی ارسال شد.');
                } else result = { moved_to: { x: proposal.x, y: proposal.y } };
              }
              else if (proposal.action === 'open_app') await api.openApp(proposal.app_id);
              else if (proposal.action === 'google_search') await api.googleSearch(proposal.query);
              else if (proposal.action === 'open_url') await api.openUrl(proposal.url);
              else if (proposal.action === 'browser_start') await api.startBrowser();
              else if (proposal.action === 'browser_list_tabs') result = await api.browserTabs();
              else if (proposal.action === 'browser_navigate') result = await api.browserNavigate(proposal.target_id, proposal.url);
              else if (proposal.action === 'browser_inspect') result = await api.browserInspect(proposal.target_id);
              else if (proposal.action === 'browser_fill_textbox') result = await api.browserFillTextbox(proposal.target_id, proposal.index, proposal.text);
              else if (proposal.action === 'browser_click_control') result = await api.browserClickControl(proposal.target_id, proposal.index, proposal.label, proposal.confirmation);
              if (!isPointerAction) recordActionEvent('step', 'درخواست اقدام به برنامهٔ مجاز ارسال شد.');
              recordActionEvent('done', 'اقدام مورد تأیید تکمیل شد.');
              note.textContent = result === null ? 'درخواست اجرا به Chrome ارسال شد.' : 'نتیجه: ' + JSON.stringify(result);
              if (isBrowserAction) orbitBrowserContext = JSON.stringify({ action: proposal.action, result: result ?? { completed: true } }).slice(0, 24000);
              if (proposal.action === 'browser_fill_textbox' && result?.ok) note.textContent += ' (متن فقط وارد شد؛ ارسال نشد.)';
            } catch (error) {
              const message = error?.message || String(error);
              if (/لغو شد|لغو/i.test(message)) recordActionEvent('cancelled', message);
              else recordActionEvent('failed', message);
              note.textContent = 'اجرا انجام نشد: ' + message;
              approve.disabled = false;
              reject.disabled = false;
            }
          });
          reject.addEventListener('click', () => {
            approve.disabled = true;
            reject.disabled = true;
            recordActionEvent('cancelled', 'پیشنهاد توسط کاربر رد شد؛ هیچ اقدامی اجرا نشد.');
            note.textContent = 'پیشنهاد توسط کاربر رد شد؛ هیچ اقدامی اجرا نشد.';
          });
          controls.append(approve, reject);
          card.appendChild(controls);
        } else {
          const note2 = document.createElement('p');
          note2.textContent = 'اجرای تعامل دیداری هنوز فعال نیست؛ تشخیص دقیق کنترل‌ها و اتصال امن به رابط کاربری در مرحله بعد تکمیل می‌شود.';
          card.appendChild(note2);
        }
        chatThread.appendChild(card);
        scrollChatToBottom();
      }

      function createAIActivity(prompt) {
        const statusEngine = window.CodexAIStatus;
        let run = null;
        let simple = statusEngine?.createSimpleTyping(null) || null;
        if (!simple) {
          simple = document.createElement('div');
          simple.className = 'ai-simple-typing';
          simple.setAttribute('role', 'status');
          simple.innerHTML = '<span class="ai-simple-dots" aria-hidden="true"><span></span><span></span><span></span></span>';
        }

        function promoteToActivity() {
          if (run) return run;
          if (!statusEngine || typeof statusEngine.createRun !== 'function') return null;
          // Every request owns its own status run. Reusing the global active run can
          // attach new SSE events to an older assistant message and leave this
          // message's compact header stuck on its initial thinking state.
          run = statusEngine.createRun(null);
          if (simple?.parentNode) simple.replaceWith(run.element);
          simple = null;
          return run;
        }

        return {
          element: simple,
          step(state, label) {
            const text = String(label || '').trim();
            if (!text) return;
            const activity = promoteToActivity();
            if (activity) activity.push(state || 'tool', text);
          },
          update(label, detail) {
            const text = String(detail || label || '').trim();
            if (!text) return;
            if (/آماده.?سازی درخواست|بررسی اتصال|آماده.?سازی پیام|ارسال درخواست به مدل|درخواست به ارائه.?دهنده.*ارسال شد|پیام به سرویس/i.test(text + ' ' + String(label || ''))) return;
            const key = /جست.?وجو|وب|search|web/i.test(text) ? 'search'
              : /خواندن|بازکردن صفحه|مطالعه|read page/i.test(text) ? 'read'
              : /فایل|بارگذار|پیوست|upload/i.test(text) ? 'files'
              : /تصویر|image|عکس/i.test(text) ? 'image'
              : /کد|code/i.test(text) ? 'code'
              : /تست|آزمایش|اجرا|run|test/i.test(text) ? 'run'
              : /داده|آمار|تحلیل داده/i.test(text) ? 'data'
              : /تحلیل|بازبینی|بررسی/i.test(text) ? 'analyze'
              : /طراحی|نوشتن|تولید/i.test(text) ? 'write'
              : /ترجمه|translate/i.test(text) ? 'translate'
              : 'tool';
            const activity = promoteToActivity();
            if (activity) activity.push(key, text);
          },
          finish() {
            if (simple?.parentNode) simple.remove();
            simple = null;
            const active = run;
            if (active) active.finish();
          },
          fail(label = 'اجرای عملیات ناموفق بود') {
            if (simple?.parentNode) simple.remove();
            simple = null;
            const active = run;
            if (active) {
              active.push('tool', label);
              active.finish();
            }
          }
        };
      }

      function openAIActivityStream(base, activityId, onActivity) {
        const controller = new AbortController();
        let resolveReady;
        const ready = new Promise((resolve) => { resolveReady = resolve; });

        (async () => {
          try {
            const response = await fetch(base + '/ai/activity/' + encodeURIComponent(activityId), {
              method: 'GET',
              headers: { ...Auth.headers(), Accept: 'text/event-stream' },
              cache: 'no-store',
              signal: controller.signal
            });
            if (!response.ok || !response.body) {
              resolveReady(false);
              return;
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let readyResolved = false;
            const handleEvent = (block) => {
              let eventName = 'message';
              const dataLines = [];
              for (const line of block.split(/\r?\n/)) {
                if (line.startsWith('event:')) eventName = line.slice(6).trim();
                else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
              }
              if (eventName === 'ready') {
                if (!readyResolved) { readyResolved = true; resolveReady(true); }
                return;
              }
              if (eventName === 'activity') {
                try {
                  const payload = JSON.parse(dataLines.join('\n'));
                  if (payload?.state && payload?.label) {
                    if (typeof onActivity === 'function') onActivity(payload);
                    else window.CodexAIStatus?.emit({ state: payload.state, label: payload.label });
                  }
                } catch (_) {}
                return;
              }
              if (eventName === 'done') controller.abort();
            };

            while (!controller.signal.aborted) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const blocks = buffer.split(/\r?\n\r?\n/);
              buffer = blocks.pop() || '';
              for (const block of blocks) handleEvent(block);
            }
            if (!readyResolved) resolveReady(false);
          } catch (_) {
            resolveReady(false);
          }
        })();

        return {
          ready,
          close() { controller.abort(); }
        };
      }

      async function sendMessage(options = {}) {
        const silentVoice = options.silentVoice === true;
        const text = silentVoice ? String(options.prompt || '').trim() : composerInput.value.trim();
        const attachments = state.attachments.slice();
        if (!text && !attachments.length) return;
        if (attachments.length > 1) { showToast('هر بار فقط یک فایل بفرست؛ می‌توانی فایل‌های بعدی را در پیام‌های جداگانه اضافه کنی.'); return; }
        const selectedFile = attachments[0]?.file || null;
        if (attachments.length && !selectedFile) { showToast('فایل انتخاب‌شده در دسترس نیست؛ دوباره آن را پیوست کن.'); return; }
        if (selectedFile) {
          const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
          if (!allowedTypes.includes(selectedFile.type)) { showToast('فعلاً فقط PDF و تصویرهای JPG، PNG و WEBP پشتیبانی می‌شوند.'); return; }
          if (selectedFile.size > 15 * 1024 * 1024) { showToast('حجم فایل نباید بیشتر از ۱۵ مگابایت باشد.'); return; }
        }
        if ((attachments.length || replikConversationAttachmentId || orbitScreenStream) && state.model !== 'gemini' && state.model !== 'replik') {
          state.model = 'gemini'; state.modelId = modelCatalog.gemini.id; state.modelLabel = modelCatalog.gemini.label; state.effort = modelCatalog.gemini.provider;
          syncModelLabels(); savePrefs();
          showToast('برای تحلیل فایل و اشتراک صفحه، مدل به Gemini تغییر کرد.');
        }
        if (replikBusy) return;
        if (/^\/orbit(?:\s|$)/i.test(text)) {
          replikBusy = true;
          if (!silentVoice) {
            state.messages.push({ role: 'user', text });
            renderReplikMessage('user', text);
            composerInput.value = '';
            composerInput.style.height = 'auto';
            mainArea.classList.remove('is-empty-chat');
            emptyHero.hidden = true;
            chatThread.hidden = false;
          }
          const pendingOrbit = silentVoice ? null : document.createElement('div');
          if (pendingOrbit) {
            pendingOrbit.className = 'msg-assistant';
            pendingOrbit.textContent = 'در حال اجرای فرمان محلی ORBIT…';
            chatThread.appendChild(pendingOrbit);
          }
          el('sendBtn').disabled = true;
          try {
            const reply = await runOrbitChatCommand(text);
            if (reply === null) throw new Error('فرمان ORBIT شناسایی نشد.');
            if (!silentVoice) {
              state.messages.push({ role: 'assistant', text: reply });
              pendingOrbit?.remove();
              renderReplikMessage('assistant', reply);
            } else {
              window.REPLIK_ORBIT_HUD?.('فرمان محلی انجام شد.');
            }
            speakOrbitReply(reply);
          } catch (error) {
            pendingOrbit?.remove();
            const reply = 'اجرای فرمان ORBIT ناموفق بود: ' + (error?.message || String(error));
            if (!silentVoice) {
              state.messages.push({ role: 'assistant', text: reply });
              renderReplikMessage('assistant', reply);
            } else {
              window.REPLIK_ORBIT_HUD?.('اجرای فرمان محلی ناموفق بود.');
              console.warn('ORBIT local voice command failed:', error);
            }
          } finally {
            replikBusy = false;
            el('sendBtn').disabled = false;
            if (!silentVoice) composerInput.focus();
          }
          return;
        }
        let base;
        try { base = replikApi(); } catch (_) { return; }
        replikBusy = true;
        const prompt = text || (attachments.length ? 'لطفاً فایل پیوست‌شده را بررسی کن.' : '');
        const displayPrompt = attachments.length ? prompt + '\n📎 ' + attachments[0].name : prompt;
        if (!silentVoice) {
          state.messages.push({ role: 'user', text: displayPrompt });
          renderReplikMessage('user', displayPrompt);
          composerInput.value = '';
          composerInput.style.height = 'auto';
          syncComposerPrimaryAction();
          mainArea.classList.remove('is-empty-chat');
          emptyHero.hidden = true;
          chatThread.hidden = false;
          syncComposerPrimaryAction();
        }
        const activity = silentVoice ? null : createAIActivity(prompt);
        const activityId = silentVoice ? null : (window.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => { const n = Math.random() * 16 | 0; return (ch === 'x' ? n : (n & 3 | 8)).toString(16); }));
        let activityStream = null;
        const pending = activity?.element || null;
        if (pending) {
          chatThread.appendChild(pending);
          scrollChatToBottom();
        }
        el('sendBtn').disabled = true;
        try {
          let attachmentId = replikConversationAttachmentId;
          let screenFrame = null;
          let orbitActionMode = false;
          let orbitAppMode = false;
          let orbitBrowserMode = false;
          if (replikScreenShareStream) {
            try { screenFrame = await captureReplikScreenFrame(); }
            catch (captureError) { showToast('گرفتن تصویر صفحه ناموفق بود؛ پیام فقط متنی ارسال می‌شود.'); }
            if (!screenFrame) showToast('تصویر صفحه هنوز آماده نیست؛ پیام فقط متنی ارسال می‌شود.');
          }
          if (window.REPLIK_ORBIT) {
            try {
              const orbitStatus = await window.REPLIK_ORBIT.getStatus();
              orbitAppMode = Boolean(orbitStatus.session_active && orbitStatus.app_control);
              orbitBrowserMode = Boolean(orbitStatus.session_active && orbitStatus.browser_control);
              orbitActionMode = orbitAppMode || orbitBrowserMode || Boolean(screenFrame && orbitStatus.session_active && orbitStatus.pointer_control);
            } catch (_) { orbitActionMode = false; orbitAppMode = false; orbitBrowserMode = false; }
          }
          if (selectedFile) {
            const existingUpload = attachments[0].remoteAttachmentId;
            if (existingUpload && attachments[0].remoteConversationId === replikConversationId) {
              attachmentId = existingUpload;
            } else {
              activity?.update('بارگذاری فایل', 'در حال بارگذاری فایل پیوست…');
              const uploadUrl = base + '/ai/documents' + (replikConversationId ? '?conversationId=' + encodeURIComponent(replikConversationId) : '');
              const uploadResponse = await fetch(uploadUrl, {
                method: 'POST',
                headers: { ...Auth.headers(), 'Content-Type': selectedFile.type, 'X-File-Name': encodeURIComponent(selectedFile.name) },
                body: selectedFile,
                cache: 'no-store'
              });
              const uploadData = await uploadResponse.json().catch(() => ({}));
              if (!uploadResponse.ok || !uploadData.attachmentId) throw new Error(uploadData.message || 'بارگذاری فایل ناموفق بود.');
              replikConversationId = uploadData.conversationId || replikConversationId;
              replikConversationAttachmentId = uploadData.attachmentId;
              attachmentId = uploadData.attachmentId;
              attachments[0].remoteAttachmentId = uploadData.attachmentId;
              attachments[0].remoteConversationId = replikConversationId;
              if (replikConversationId) persistLastConversation(replikConversationId);
            }
          }
          const chatBase = base;
          if (activityId) {
            activityStream = openAIActivityStream(chatBase, activityId, (step) => {
              if (!silentVoice) activity?.step(step.state, step.label);
            });
            await activityStream.ready;
          }
          const response = await fetch(chatBase + '/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...Auth.headers() },
            body: JSON.stringify({
              ...(!silentVoice && replikConversationId ? { conversationId: replikConversationId } : {}),
              ...(activityId ? { activityId } : {}),
              ...(attachmentId ? { attachmentId } : {}),
              message: prompt,
              ...(screenFrame ? { screenFrame } : {}),
              ...(orbitActionMode ? { orbitActionMode: true } : {}),
              ...(orbitAppMode ? { orbitAppMode: true } : {}),
              ...(orbitBrowserMode ? { orbitBrowserMode: true } : {}),
              ...(orbitBrowserMode && orbitBrowserContext ? { orbitBrowserContext } : {}),
              persona: 'buddy',
              model: 'replik',
              modelId: undefined,
              localDate: new Date().toISOString().slice(0, 10),
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
            })
          });
          let data = await response.json().catch(() => ({}));
          if (response.status === 202 && data.jobId) {
            if (data.message) activity?.update(data.title || 'در حال اجرای وظیفه', data.message);
            const deadline = Date.now() + 570000;
            while (Date.now() < deadline) {
              await new Promise(resolve => setTimeout(resolve, 3000));
              const jobResponse = await fetch(base + '/ai/jobs/' + encodeURIComponent(data.jobId), { headers: Auth.headers(), cache: 'no-store' });
              const job = await jobResponse.json().catch(() => ({}));
              if (!jobResponse.ok) throw new Error(job.message || 'وضعیت پاسخ دریافت نشد.');
              const progressMessage = typeof job.progress === 'string' ? job.progress : job.progress?.message;
              if (job.message || progressMessage) activity?.update(job.title || 'در حال انجام وظیفه', job.message || progressMessage);
              if (job.status === 'failed') throw new Error(job.error || 'پردازش درخواست ناموفق بود.');
              if (job.status === 'completed' && job.result) { activity?.finish(); data = job.result; break; }
            }
          }
          if (!response.ok && response.status !== 202) throw new Error(data.message || 'ارسال پیام به REPLIK ناموفق بود.');
          if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('پاسخ معتبری از سرور دریافت نشد.');
          if (!silentVoice) {
            replikConversationId = data.conversationId || replikConversationId;
            if (replikConversationId) persistLastConversation(replikConversationId);
            state.messages.push({ role: 'assistant', text: data.reply });
            if (attachments.length) { state.attachments = []; renderChips(); }
            if (attachmentId) replikConversationAttachmentId = attachmentId;
            activity?.finish();
            const examFiles = registerExamPaperArtifacts(data.examPaper, data.answerKeyPaper);
            renderReplikMessage('assistant', data.reply, { prompt, attachments, files: examFiles });
            if (data.orbitActionProposal) renderOrbitActionProposal(data.orbitActionProposal);
            await refreshReplikRecents();
            setTimeout(() => { void refreshReplikRecents(); }, 900);
            composerInput.focus();
          } else {
            activity?.finish();
            if (data.orbitActionProposal) renderOrbitActionProposal(data.orbitActionProposal);
            window.REPLIK_ORBIT_HUD?.('پاسخ آماده است.');
          }
          speakOrbitReply(data.reply);
        } catch (error) {
          activity?.fail('پردازش ناموفق بود');
          if (!silentVoice) {
            showToast(error.message || 'ارتباط با سرویس چت برقرار نشد.');
            state.messages.pop();
          } else {
            window.REPLIK_ORBIT_HUD?.('اجرای فرمان صوتی ناموفق بود.');
            console.warn('ORBIT voice command failed:', error);
          }
        } finally {
          activityStream?.close();
          replikBusy = false;
          el('sendBtn').disabled = false;
          if (!silentVoice) {
            syncComposerPrimaryAction();
            composerInput.focus();
          }
        }
      }

      window.REPLIK_RUNTIME_SEND = (options) => sendMessage(options || {});
      el('sendBtn').addEventListener('click', handleComposerPrimaryAction);
      voiceCallBtn?.addEventListener('click', handleGeminiLiveButton);

      // The small microphone button is dictation; the main send button starts Gemini Live.
      const composerMicBtn = el('micBtn');
      const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
      let composerDictation = null;
      let composerDictationBase = '';
      let composerDictationFinal = '';
      if (composerMicBtn) {
        if (!SpeechRecognitionClass) {
          composerMicBtn.title = 'تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود';
          composerMicBtn.setAttribute('aria-label', 'Voice input unavailable');
        } else {
          composerMicBtn.addEventListener('click', () => {
            if (orbitLiveCallActive) {
              showToast('تماس زنده در حال شنیدن است؛ برای دیکته، ابتدا تماس را پایان بده.');
              return;
            }
            if (composerDictation) {
              composerDictation.stop();
              return;
            }
            try {
              const recognition = new SpeechRecognitionClass();
              composerDictation = recognition;
              composerDictationBase = composerInput.value.trim();
              composerDictationFinal = '';
              recognition.lang = state.settings.language === 'Persian' ? 'fa-IR' : 'en-US';
              recognition.continuous = false;
              recognition.interimResults = true;
              recognition.maxAlternatives = 1;
              composerMicBtn.classList.add('mic-listening');
              composerMicBtn.title = 'توقف ورود صوتی';
              composerMicBtn.setAttribute('aria-label', 'Stop voice input');
              recognition.onresult = (event) => {
                let interim = '';
                for (let index = event.resultIndex; index < event.results.length; index += 1) {
                  const transcript = event.results[index][0]?.transcript || '';
                  if (event.results[index].isFinal) composerDictationFinal += transcript;
                  else interim += transcript;
                }
                const spoken = (composerDictationFinal + ' ' + interim).trim();
                composerInput.value = [composerDictationBase, spoken].filter(Boolean).join(composerDictationBase ? ' ' : '');
                composerInput.dispatchEvent(new Event('input', { bubbles: true }));
              };
              recognition.onerror = (event) => {
                const message = event.error === 'not-allowed' || event.error === 'service-not-allowed'
                  ? 'اجازه استفاده از میکروفون داده نشد.'
                  : event.error === 'no-speech' ? 'صدایی تشخیص داده نشد.' : 'ورود صوتی ناموفق بود.';
                if (event.error !== 'no-speech') showToast(message);
              };
              recognition.onend = () => {
                if (composerDictation === recognition) composerDictation = null;
                composerMicBtn.classList.remove('mic-listening');
                composerMicBtn.title = 'Voice input';
                composerMicBtn.setAttribute('aria-label', 'Voice input');
                composerInput.focus();
              };
              recognition.start();
            } catch (error) {
              composerDictation = null;
              composerMicBtn.classList.remove('mic-listening');
              composerMicBtn.title = 'Voice input';
              showToast(error?.message || 'ورود صوتی شروع نشد.');
            }
          });
        }
      }
      window.addEventListener('pagehide', () => {
        try { composerDictation?.stop(); } catch (_) {}
      }, { once: true });

      composerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });

      function modelStatusLabel(status) {
        return status === 'online' ? 'متصل' : status === 'unconfigured' ? 'تنظیم‌نشده' :
          status === 'offline' ? 'قطع' : 'نامشخص';
      }
      function getProviderRows(definition, statusData = null) {
        const providers = new Map((Array.isArray(statusData?.providers) ? statusData.providers : []).map(item => [item.id, item]));
        const provider = providers.get(definition.id);
        const rows = Array.isArray(provider?.models) ? provider.models.map(item => ({ id: item.id, status: item.status || provider.status })) : [];
        return { provider, rows };
      }
      function renderProviderModels(definition, statusData = null) {
        if (!modelModelsList) return;
        const { provider, rows } = getProviderRows(definition, statusData);
        modelModelsList.replaceChildren();
        if (definition.id === 'custom') {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'model-model-option';
          button.dataset.model = 'custom';
          button.dataset.modelId = 'local-model';
          button.dataset.modelLabel = '9Router · مدل تجمیعی';
          button.dataset.providerLabel = '9Router Proxy';
          button.setAttribute('aria-pressed', String(state.model === 'custom'));
          const name = document.createElement('span');
          name.textContent = '9Router · مدل پیش‌فرض';
          const status = document.createElement('span');
          status.className = 'model-model-status';
          status.textContent = 'اتصال از طریق تنظیمات Render';
          button.append(name, status);
          modelModelsList.appendChild(button);
          return;
        }
        if (!provider || !rows.length) {
          const note = document.createElement('div');
          note.className = 'model-menu-loading';
          note.textContent = 'مدلی از بک‌اند برای این سرویس دریافت نشد.';
          modelModelsList.appendChild(note);
          return;
        }
        for (const row of rows) {
          const modelLabel = row.id;
          const status = row.status || provider?.status || 'unknown';
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'model-model-option';
          button.dataset.model = definition.id;
          button.dataset.modelId = row.id;
          button.dataset.modelLabel = modelLabel;
          button.dataset.providerLabel = definition.label;
          button.disabled = status === 'offline' || status === 'unconfigured' || !provider;
          button.setAttribute('aria-pressed', String(state.model === definition.id && state.modelId === row.id));
          const name = document.createElement('span');
          name.textContent = modelLabel;
          const sub = document.createElement('span');
          sub.className = 'model-model-status';
          sub.textContent = modelStatusLabel(status);
          button.append(name, sub);
          modelModelsList.appendChild(button);
        }
      }
      function renderModelOptions(statusData = null) {
        if (!modelProviderList) return;
        modelProviderList.replaceChildren();
        const providers = Array.isArray(statusData?.providers) ? statusData.providers : null;
        if (!providers) {
          const note = document.createElement('div');
          note.className = 'model-menu-loading';
          note.textContent = Auth?.get?.()
            ? 'در حال دریافت وضعیت واقعی ارائه‌دهنده‌ها از سرور…'
            : 'برای دریافت فهرست واقعی مدل‌ها ابتدا وارد حساب شو.';
          modelProviderList.appendChild(note);
          return;
        }
        const providerMap = new Map(providers.map(item => [item.id, item]));
        modelProviderCatalog.filter(definition => definition.id === 'custom' || providerMap.has(definition.id)).forEach(definition => {
          const provider = providerMap.get(definition.id);
          const rows = Array.isArray(provider.models) ? provider.models : [];
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'model-provider-card';
          button.dataset.provider = definition.id;
          button.setAttribute('aria-expanded', String(activeModelProvider === definition.id));
          const mark = document.createElement('span');
          mark.className = 'model-provider-mark';
          mark.textContent = definition.label.split(/\\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase();
          const copy = document.createElement('span');
          copy.className = 'model-provider-copy';
          const name = document.createElement('span');
          name.className = 'model-provider-name';
          name.textContent = provider.name || definition.label;
          const meta = document.createElement('span');
          meta.className = 'model-provider-meta';
          meta.textContent = modelStatusLabel(provider.status || 'unknown') + ' · ' + rows.length + ' مدل از سرور';
          copy.append(name, meta);
          const arrow = document.createElement('span');
          arrow.className = 'model-provider-chevron';
          arrow.textContent = '›';
          button.append(mark, copy, arrow);
          modelProviderList.appendChild(button);
        });
        if (!modelProviderList.childElementCount) {
          const note = document.createElement('div');
          note.className = 'model-menu-loading';
          note.textContent = 'هیچ ارائه‌دهنده‌ای از بک‌اند گزارش نشد.';
          modelProviderList.appendChild(note);
        }
      }
      async function refreshAIModelStatus() {
        if (typeof API_BASE_URL === 'undefined' || typeof Auth === 'undefined' || !Auth.get()) {
          renderModelOptions(null);
          return;
        }
        try {
          const response = await fetch(API_BASE_URL + '/ai/model-status', { headers: Auth.headers(), cache: 'no-store' });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !Array.isArray(data.providers)) throw new Error(data.message || 'Model status unavailable');
          renderModelOptions(data);
          window.REPLIK_MODEL_STATUS = data;
        } catch (error) {
          console.warn('AI model status refresh failed:', error);
          renderModelOptions(null);
        }
      }
      window.REPLIK_REFRESH_MODEL_STATUS = refreshAIModelStatus;

      // Load real REPLIK conversation history after the authenticated desktop page is ready.\n      setTimeout(loadReplikHistory, 0);
      renderModelOptions(null);
      setTimeout(refreshAIModelStatus, 250);
      setTimeout(refreshAIModelStatus, 1800);

      // The composer voice call is independent from the ORBIT automation HUD and controls.
      async function handleComposerPrimaryAction() {
        if (replikBusy) {
          showToast('ابتدا صبر کن پاسخ فعلی کامل شود.');
          return;
        }
        await sendMessage();
        syncComposerPrimaryAction();
      }
      async function handleGeminiLiveButton() {
        if (voiceCallBtn?.disabled) return;
        if (orbitLiveCallActive) {
          await stopGeminiLiveCall();
          return;
        }
        if (orbitLivePhase === 'stopping') return;
        const consent = state.settings.language === 'Persian'
          ? 'اجازه می‌دهی میکروفون برای تماس صوتی زنده Gemini فعال شود؟ صدایت مستقیماً به Gemini Live می‌رود و فقط در صورت روشن‌کردن اشتراک صفحه، تصویر نمایشگر هم ارسال می‌شود. هر زمان می‌توانی تماس را متوقف کنی.'
          : 'Allow microphone access for a Gemini Live call? Audio is streamed directly to Gemini Live. Your screen is only shared when you explicitly turn on screen sharing. You can stop the call at any time.';
        if (!window.confirm(consent)) return;
        if (voiceCallBtn) voiceCallBtn.disabled = true;
        try {
          await startGeminiLiveCall();
        } catch (error) {
          showToast('شروع تماس صوتی Gemini ناموفق بود: ' + (error?.message || error));
          console.warn('Gemini Live call start failed:', error);
        } finally {
          if (voiceCallBtn && orbitLivePhase !== 'stopping') voiceCallBtn.disabled = false;
          syncComposerPrimaryAction();
        }
      }

      // Search Command Palette (Chats, Files, Settings Tabs, Projects, Commands)
      let searchActiveIdx = 0;
      let currentSearchItems = [];

      function startNewChat() {
        replikConversationId = null;
        replikConversationAttachmentId = null;
        persistLastConversation(null);
        orbitBrowserContext = "";
        state.messages = [];
        chatThread.innerHTML = '';
        closeArtifactPanel();
        switchView('chat');
      }

      function highlightSearchItem() {
        searchResults.querySelectorAll('[data-sr]').forEach((btn, i) => {
          btn.style.background = i === searchActiveIdx ? 'rgba(255, 255, 255, 0.08)' : '';
        });
      }

      function renderSearchResults(q) {
        const query = (q || '').toLowerCase().trim();
        const commands = [
          { label: 'New chat', sub: '⌘N', run: startNewChat },
          { label: 'Toggle ORBIT Live Mode', sub: '⌃Space', run: () => toggleORBIT() },
          { label: 'Toggle Sidebar', sub: '⌘B', run: toggleSidebar },
          { label: 'Open Settings', sub: '⌘,', run: () => openSettingsTab('general') },
          { label: 'Settings: General & Theme', sub: 'Settings', run: () => openSettingsTab('general') },
          { label: 'Settings: Personalization (AGENTS.md)', sub: 'Settings', run: () => openSettingsTab('personalization') },
          { label: 'Settings: Local Environments', sub: 'Settings', run: () => openSettingsTab('environments') },
          { label: 'Settings: Models & Reasoning', sub: 'Settings', run: () => openSettingsTab('models') },
          { label: 'Settings: Approval & Sandbox', sub: 'Settings', run: () => openSettingsTab('approval') },
          { label: 'Settings: Plugins & Connectors', sub: 'Settings', run: () => openSettingsTab('connectors') },
          { label: 'Settings: Data & Account', sub: 'Settings', run: () => openSettingsTab('account') },
          { label: 'Your library', sub: 'View', run: () => switchView('prs') },
          { label: 'My plans', sub: 'View', run: () => switchView('scheduled') },
          { label: 'Plugins & Integrations', sub: 'View', run: () => switchView('plugins') },
          { label: 'AI provider status', sub: 'View', run: () => switchView('explore') },
        ];
        const fileItems = Array.from(fileRegistry.values()).map((f) => ({
          label: f.icon + ' ' + f.name,
          sub: f.badge || 'File',
          run: () => openArtifactPanel(f.id)
        }));
        const recents = state.recents.map((r) => ({ label: r, sub: 'Recent', run: () => switchView('chat') }));
        currentSearchItems = [...recents, ...fileItems, ...commands].filter(
          (item) => !query || item.label.toLowerCase().includes(query) || item.sub.toLowerCase().includes(query)
        );
        searchActiveIdx = 0;

        searchResults.innerHTML = currentSearchItems.length
          ? currentSearchItems.map((item, idx) =>
              '<button class="popover-item" type="button" data-sr="' + idx + '">' +
                '<span>' + item.label.replace(/</g, '&lt;') + '</span>' +
                '<span class="popover-item-sub">' + item.sub + '</span>' +
              '</button>'
            ).join('')
          : '<div class="empty-muted" style="padding:12px;">No matching commands, files, or chats</div>';

        searchResults.querySelectorAll('[data-sr]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-sr'));
            searchModal.hidden = true;
            if (currentSearchItems[idx]) currentSearchItems[idx].run();
          });
        });
        highlightSearchItem();
      }

      function openSearch() {
        closeAllDropdowns();
        searchModal.hidden = false;
        searchPaletteInput.value = '';
        renderSearchResults('');
        setTimeout(() => searchPaletteInput.focus(), 20);
      }

      el('searchBtn').addEventListener('click', openSearch);
      searchPaletteInput.addEventListener('input', () => renderSearchResults(searchPaletteInput.value));
      searchPaletteInput.addEventListener('keydown', (e) => {
        if (!currentSearchItems.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          searchActiveIdx = (searchActiveIdx + 1) % currentSearchItems.length;
          highlightSearchItem();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          searchActiveIdx = (searchActiveIdx - 1 + currentSearchItems.length) % currentSearchItems.length;
          highlightSearchItem();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = currentSearchItems[searchActiveIdx];
          searchModal.hidden = true;
          if (chosen) chosen.run();
        }
      });
      searchModal.addEventListener('click', (e) => {
        if (e.target === searchModal) searchModal.hidden = true;
      });

      // Preferences Persistence & Language Application
      const PREFS_KEY = 'replik_workspace_prefs_v2';
      function savePrefs() {
        try {
          localStorage.setItem(PREFS_KEY, JSON.stringify({
            model: state.model,
            modelId: state.modelId,
            modelLabel: state.modelLabel,
            effort: state.effort,
            approval: state.approval,
            settings: state.settings
          }));
        } catch (_) {}
      }

      function applyLanguage(lang) {
        state.settings.language = lang === 'Persian' ? 'Persian' : 'English';
        const isFa = state.settings.language === 'Persian';
        document.documentElement.lang = isFa ? 'fa' : 'en';
        // Keep the main chat layout stable; apply RTL to the settings dialog only.
        if (settingsModal) settingsModal.dir = isFa ? 'rtl' : 'ltr';
        const heroHeading = document.querySelector('.hero-heading');
        if (heroHeading) heroHeading.textContent = isFa ? 'امروز چه چیزی بسازیم؟' : 'What should we build?';
        composerInput.placeholder = isFa ? 'هر دستوری بنویسید...' : 'Do anything';
        const translations = {
          'Settings':'تنظیمات','General':'عمومی','Appearance':'ظاهر','Personalization':'شخصی‌سازی',
          'Local Environments':'محیط‌های محلی','Models & Reasoning':'مدل‌ها و استدلال',
          'Approval & Sandbox':'تأیید و محیط ایزوله','Plugins & Connectors':'افزونه‌ها و اتصال‌ها',
          'Data & Account':'داده‌ها و حساب','Version & Updates':'نسخه و به‌روزرسانی','Language':'زبان',
          'REPLIK Desktop':'نسخه دسکتاپ REPLIK',
          'Check for signed releases and install updates without removing the application.':'نسخه‌های امضاشده را بررسی و بدون حذف برنامه نصب کن.',
          'Current version':'نسخه فعلی',
          'The version installed on this computer.':'نسخه نصب‌شده روی این رایانه.',
          'Automatically check for updates':'بررسی خودکار به‌روزرسانی‌ها',
          'Check for a new version when the app starts. Installation always requires your action.':'هنگام اجرای برنامه نسخه جدید را بررسی کن؛ نصب همیشه با اقدام خودت انجام می‌شود.',
          'Update status':'وضعیت به‌روزرسانی',
          'Not checked yet.':'هنوز بررسی نشده است.',
          'Check for updates':'بررسی نسخه جدید',
          'Download and install':'دریافت و نصب',
          'A new signed version is ready to install.':'نسخه امضاشده جدید آماده نصب است.',
          'You are using the latest available version.':'از آخرین نسخه موجود استفاده می‌کنی.',
          "Updates are verified with the app's signing key before installation. The app will restart to complete an update.":'پیش از نصب، امضای به‌روزرسانی بررسی می‌شود. برای تکمیل نصب، برنامه دوباره راه‌اندازی خواهد شد.',
          'Workspace display language':'زبان نمایش محیط کار',
          'ORBIT Live Screen Vision':'نمای زنده صفحه ORBIT',
          'Show live screen-watching indicator in ORBIT HUD':'نمایش وضعیت مشاهده صفحه در پنل ORBIT',
          'Sound effects':'افکت‌های صوتی','Play subtle audio cues on task completion':'پخش صدای کوتاه پس از پایان کار',
          'Voice replies':'پاسخ صوتی','Let ORBIT read its replies aloud while voice activation is running':'هنگام فعال بودن شنود، پاسخ‌های ORBIT با صدا خوانده شوند',
          'ORBIT voice activation':'گفتگوی زنده Gemini برای ORBIT',
          'Click once to request microphone access. While enabled, ORBIT listens for “ORBIT” or «اوربیت» and then waits for your command.':'با یک‌بار کلیک تماس صوتی زنده Gemini شروع می‌شود؛ صدا مستقیم و پیوسته پردازش می‌شود و پاسخ را با صدا می‌شنوی.',
          'Enable microphone and listening':'شروع گفتگوی زنده Gemini',
          'Stop microphone listening':'پایان تماس زنده Gemini',
          'Microphone is off':'تماس زنده خاموش است',
          'Microphone active · waiting for “ORBIT”':'تماس زنده فعال است · آماده شنیدن',
          'While listening is on, short audio segments are sent to the authenticated transcription service to detect the wake word. The microphone stays active until you stop it or close the app. You can revoke access at any time with the stop button or Emergency stop.':'در تماس زنده، صدا از مسیر Gemini Live پردازش می‌شود و از تبدیل قطعه‌ای صدا به متن استفاده نمی‌شود. با روشن‌کردن اشتراک صفحه ORBIT، تصویر نمایشگر هم در همان تماس ارسال می‌شود. هر زمان می‌توانی تماس را متوقف کنی.',
          'ORBIT Desktop Control':'کنترل دسکتاپ ORBIT',
          'Start a session, then separately allow app launching, browser inspection and text entry, mouse control, or screen preview. All permissions start disabled.':'۱) نشست را شروع کن. ۲) مجوز موس را فعال کن. ۳) نمایشگر کامل را به اشتراک بگذار. همه مجوزها در آغاز خاموش هستند.',
          'Start session':'شروع نشست','Enable app launching':'فعال‌سازی اجرای برنامه‌ها',
          'Revoke app launching':'لغو مجوز اجرای برنامه‌ها',
          'Enable browser control':'فعال‌سازی کنترل مرورگر','Revoke browser control':'لغو مجوز کنترل مرورگر',
          'Enable mouse control':'فعال‌سازی کنترل موس','Revoke mouse control':'لغو مجوز کنترل موس',
          'Emergency stop':'توقف اضطراری','Refresh status':'به‌روزرسانی وضعیت',
          'Share screen preview':'اشتراک‌گذاری صفحه','Share full monitor':'اشتراک‌گذاری نمایشگر کامل','Stop screen preview':'توقف اشتراک صفحه',
          'Test mouse movement':'آزمایش حرکت موس',
          'After pressing, release the mouse and keyboard for about two seconds so ORBIT can take control.':'پس از فشردن، حدود دو ثانیه موس و صفحه‌کلید را رها کن تا ORBIT کنترل را به دست بگیرد.',
          'Screen preview off':'پیش‌نمایش صفحه خاموش است',
          'Screen preview active · one frame per sent message':'پیش‌نمایش فعال است · یک تصویر ثابت به هر پیام پیوست می‌شود',
          'Session inactive':'نشست غیرفعال است','Desktop runtime unavailable':'نسخه دسکتاپ در دسترس نیست',
          'Connection error':'خطا در اتصال','Mouse control: user':'کنترل موس: در اختیار شما',
          'Mouse control: ORBIT':'کنترل موس: در اختیار ORBIT',
          'Session active · mouse permission off':'نشست فعال · مجوز موس خاموش است',
          'Mouse control remains off until you enable it here.':'کنترل موس تا زمان فعال‌سازی از این بخش خاموش می‌ماند.',
          'With your permission, one still frame is attached to each chat message sent while preview is active. No continuous video or audio is uploaded. Stop sharing here or use Emergency stop.':'با اجازه تو، هنگام فعال بودن پیش‌نمایش فقط یک تصویر ثابت به هر پیام چت پیوست می‌شود. ویدئو یا صدای پیوسته بارگذاری نمی‌شود. اشتراک‌گذاری را از همین‌جا یا با توقف اضطراری قطع کن.',
          'Color Mode':'حالت رنگ','Switch between Dark and Light workspace appearance':'تغییر بین ظاهر تیره و روشن محیط کار',
          'Automatically check for updates':'بررسی خودکار به‌روزرسانی‌ها',
          'Keep REPLIK desktop and CLI up to date':'نسخه دسکتاپ REPLIK و ابزار خط فرمان را به‌روز نگه دار'
        };
        const reverseTranslations = Object.fromEntries(Object.entries(translations).map(([english, persian]) => [persian, english]));
        const translateSettings = () => {
          const persian = state.settings.language === 'Persian';
          document.querySelectorAll('.settings-nav-title, .settings-tab-btn span, #settingsBody .setting-label, #settingsBody .setting-desc, #settingsBody button, #settingsBody .status-chip, #settingsModalTitle').forEach(node => {
            const current = (node.textContent || '').trim();
            const next = persian ? translations[current] : reverseTranslations[current];
            if (next) node.textContent = next;
          });
          const titles = {
            general:'عمومی', appearance:'ظاهر', personalization:'شخصی‌سازی',
            environments:'محیط‌های محلی', models:'مدل‌ها و استدلال',
            approval:'تأیید و محیط ایزوله', connectors:'افزونه‌ها و اتصال‌ها', account:'داده‌ها و حساب', updates:'نسخه و به‌روزرسانی'
          };
          const englishTitles = {
            general:'General', appearance:'Appearance', personalization:'Personalization',
            environments:'Local Environments', models:'Models & Reasoning',
            approval:'Approval & Sandbox', connectors:'Plugins & Connectors', account:'Data & Account', updates:'Version & Updates'
          };
          if (settingsModalTitle) settingsModalTitle.textContent = persian ? (titles[state.settingsTab] || 'تنظیمات') : (englishTitles[state.settingsTab] || 'Settings');
        };
        translateSettings();
        if (window.MutationObserver && settingsBody && !window.__replikOrbitLanguageObserver) {
          window.__replikOrbitLanguageObserver = new MutationObserver(translateSettings);
          window.__replikOrbitLanguageObserver.observe(settingsBody, { childList: true, subtree: true, characterData: true });
        }
        let hud = document.getElementById('replikOrbitHud');
        let hudMessageTimer = null;
        let hudFadeTimer = null;
        if (!hud) {
          hud = document.createElement('div');
          hud.id = 'replikOrbitHud';
          hud.setAttribute('role', 'status');
          hud.setAttribute('aria-live', 'polite');
          hud.style.cssText = 'position:fixed;z-index:99999;top:14px;right:16px;left:auto;transform:none;display:none;align-items:center;max-width:min(420px,calc(100vw - 32px));padding:10px 15px;border:1px solid var(--border-strong);border-radius:14px;background:var(--bg-surface);color:var(--text-primary);box-shadow:0 10px 30px rgba(0,0,0,.16);font:500 12px/1.6 var(--font-sans,Inter,sans-serif);pointer-events:none;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);opacity:0;transition:opacity .18s ease';
          hud.innerHTML = '<span id="replikOrbitHudText"></span>';
          document.body.appendChild(hud);
        }
        if (!document.getElementById('replik-orbit-hud-theme')) {
          const hudTheme = document.createElement('style');
          hudTheme.id = 'replik-orbit-hud-theme';
          hudTheme.textContent = '#replikOrbitHud{background:var(--bg-surface)!important;color:var(--text-primary)!important;border-color:var(--border-strong)!important;box-shadow:0 10px 30px rgba(0,0,0,.16)!important}#replikOrbitHudText{color:inherit}@media(max-width:620px){#replikOrbitHud{right:12px!important;max-width:calc(100vw - 24px)!important}}';
          document.head.appendChild(hudTheme);
        }
        window.REPLIK_ORBIT_HUD = (message, visible = true, durationMs = 3200) => {
          clearTimeout(hudMessageTimer);
          clearTimeout(hudFadeTimer);
          const textNode = document.getElementById('replikOrbitHudText');
          if (textNode) textNode.textContent = String(message || '');
          if (!visible || !String(message || '').trim()) {
            hud.style.opacity = '0';
            hudFadeTimer = setTimeout(() => { hud.style.display = 'none'; }, 200);
            return;
          }
          hud.style.display = 'flex';
          requestAnimationFrame(() => { hud.style.opacity = '1'; });
          const duration = Number.isFinite(Number(durationMs))
            ? Math.min(8000, Math.max(800, Number(durationMs)))
            : 3200;
          hudMessageTimer = setTimeout(() => {
            hud.style.opacity = '0';
            hudFadeTimer = setTimeout(() => { hud.style.display = 'none'; }, 200);
          }, duration);
        };
        // Keep the floating HUD hidden until a real ORBIT event or user action occurs.
        window.REPLIK_ORBIT_HUD('', false);
      }

      function loadPrefs() {
        try {
          const raw = localStorage.getItem(PREFS_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          const savedProvider = 'replik';
          state.model = savedProvider;
          state.modelId = modelCatalog[savedProvider].id;
          state.modelLabel = modelCatalog[savedProvider].label;
          state.effort = modelCatalog[savedProvider].provider;
          syncModelLabels();
          if (parsed.approval) {
            state.approval = parsed.approval;
            el('approvalLabel').textContent = state.approval;
          }
          if (parsed.settings) {
            Object.assign(state.settings, parsed.settings);
            if (parsed.settings) { delete parsed.settings.customInstructions; delete parsed.settings.memoryEnabled; }
          if (parsed.settings.connectors) {
              Object.assign(state.settings.connectors, parsed.settings.connectors);
            }
          }
          applyColorMode(state.settings.colorMode || 'Dark');
          applyTheme(state.settings.theme);
          applyLanguage(state.settings.language);
        } catch (_) {}
      }
      loadPrefs();
      applyLanguage(state.settings.language);

      // Populate the workspace identity from the authenticated Madar account.
      async function syncWorkspaceIdentity() {
        if (typeof Auth === 'undefined' || !Auth.get() || typeof Auth.me !== 'function') return;
        try {
          const user = await Auth.me();
          if (!user) {
            document.querySelectorAll('.profile-name, .profile-popover-name').forEach(node => { node.textContent = 'حساب کاربری'; });
            document.querySelectorAll('.avatar-green').forEach(node => { node.textContent = 'م'; });
            document.querySelectorAll('.user-plan-tag, .profile-popover-plan').forEach(node => { node.textContent = ''; node.hidden = true; });
            return;
          }
          const displayName = String(user.name || user.email || 'حساب کاربری').trim();
          const initial = Array.from(displayName)[0] || 'م';
          document.querySelectorAll('.profile-name, .profile-popover-name').forEach(node => { node.textContent = displayName; });
          document.querySelectorAll('.avatar-green').forEach(node => { node.textContent = initial; });
          const plan = typeof user.plan === 'string' && user.plan.trim() ? user.plan.trim() : '';
          document.querySelectorAll('.user-plan-tag, .profile-popover-plan').forEach(node => {
            node.textContent = plan ? (node.classList.contains('user-plan-tag') ? '· ' + plan : plan) : '';
            node.hidden = !plan;
          });
          const workspaceAction = document.querySelector('[data-msg^="Workspace:"]');
          if (workspaceAction) workspaceAction.setAttribute('data-msg', 'Workspace: ' + displayName + (plan ? ' · ' + plan : ''));
        } catch (error) {
          console.warn('Madar account identity could not be loaded:', error);
        }
      }
      setTimeout(() => { void syncWorkspaceIdentity(); }, 0);

      // REPLIK REPLIK 8-Tab Settings Modal
      const tabTitles = {
        general: 'General',
        appearance: 'Appearance',
        personalization: 'Personalization',
        environments: 'Local Environments',
        models: 'Models & Reasoning',
        approval: 'Approval & Sandbox',
        connectors: 'Plugins & Connectors',
        account: 'Data & Account',
        updates: 'Version & Updates'
      };

      function renderSettingsBody() {
        if (!settingsModal || !settingsBody || !settingsModalTitle) return;
        const tab = state.settingsTab;
        settingsModalTitle.textContent = tabTitles[tab];
        const s = state.settings;

        if (tab === 'general') {
          settingsBody.innerHTML = `
            <div class="setting-row">
              <div><div class="setting-label">Language</div><div class="setting-desc">Workspace display language</div></div>
              <select class="setting-select" id="modalLangSelect">
                <option ${s.language === 'English' ? 'selected' : ''}>English</option>
                <option ${s.language === 'Persian' ? 'selected' : ''}>Persian</option>
              </select>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">ORBIT Live Screen Vision</div><div class="setting-desc">Show live screen-watching indicator in ORBIT HUD</div></div>
              <button class="toggle-switch ${s.skydiveVision ? 'on' : ''}" type="button" data-toggle="skydiveVision"><span class="toggle-knob"></span></button>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Sound effects</div><div class="setting-desc">Play subtle audio cues on task completion</div></div>
              <button class="toggle-switch ${s.soundEffects ? 'on' : ''}" type="button" data-toggle="soundEffects"><span class="toggle-knob"></span></button>
            </div>
<div class="setting-row">
              <div><div class="setting-label">Voice replies</div><div class="setting-desc">Let ORBIT read its replies aloud while voice activation is running</div></div>
              <button class="toggle-switch ${s.voiceReplies ? 'on' : ''}" type="button" data-toggle="voiceReplies"><span class="toggle-knob"></span></button>
            </div>
            <section id="orbitVoicePanel" class="orbit-settings-card">
              <div>
                <div class="setting-label">Gemini Live voice call</div>
                <div class="setting-desc">Start a direct, full-duplex Gemini Live conversation. ORBIT can also send the selected screen preview to the same live session.</div>
              </div>
              <div class="orbit-settings-inline">
                <button class="connector-btn" type="button" id="orbitVoiceWakeBtn">Start Gemini Live voice</button>
                <span class="status-chip" id="orbitVoiceStatus" role="status">Live voice is off</span>
              </div>
              <div class="setting-desc">The microphone streams directly to Gemini Live; no chunked speech-to-text request is used. Start “Share full monitor” to include live screen frames in the same call. Stop the call or use Emergency stop to revoke microphone access.</div>
            </section>
            <section class="orbit-settings-card">
              <div>
                <div class="setting-label">ORBIT Desktop Control</div>
                <div class="setting-desc">Start a session, then separately allow app launching, browser inspection and text entry, mouse control, or screen preview. All permissions start disabled.</div>
              </div>
              <div class="orbit-settings-inline">
                <span id="orbitSessionStatus" class="status-chip" role="status">Checking desktop connection…</span>
                <button class="connector-btn" type="button" id="orbitRefreshBtn">Refresh status</button>
              </div>
              <div class="orbit-settings-actions">
                <button class="connector-btn" type="button" id="orbitStartBtn">Start session</button>
                <button class="connector-btn" type="button" id="orbitAppControlBtn" disabled>Enable app launching</button>
                <button class="connector-btn" type="button" id="orbitBrowserControlBtn" disabled>Enable browser control</button>
                <button class="connector-btn" type="button" id="orbitPointerBtn" disabled>Enable mouse control</button>
                <button class="connector-btn" type="button" id="orbitStopBtn" disabled>Emergency stop</button>
              </div>
              <div class="orbit-settings-inline">
                <button class="connector-btn" type="button" id="orbitScreenPreviewBtn">Share full monitor</button>
                <span id="orbitScreenPreviewStatus" class="setting-desc" role="status">Screen preview off</span>
              </div>
              <video id="orbitScreenPreviewVideo" class="orbit-screen-preview" muted autoplay playsinline hidden></video>
              <div class="orbit-settings-inline">
                <button class="connector-btn" type="button" id="orbitTestPointerBtn" disabled>Test mouse movement</button>
                <span class="setting-desc">After pressing, release the mouse and keyboard for about two seconds so ORBIT can take control.</span>
              </div>
              <div class="setting-desc">With your permission, one still frame is attached to each chat message sent while preview is active. No continuous video or audio is uploaded. Stop sharing here or use Emergency stop.</div>
              <div id="orbitControlMessage" class="setting-desc" role="status" aria-live="polite">Mouse control remains off until you enable it here.</div>
            </section>`;
        } else if (tab === 'appearance') {
          settingsBody.innerHTML = `
            <div class="setting-row" style="flex-direction:column;align-items:stretch;">
              <div>
                <div class="setting-label">Color Mode</div>
                <div class="setting-desc">Switch between Dark and Light workspace appearance</div>
              </div>
              <div class="color-mode-grid">
                <button class="color-mode-card ${s.colorMode !== 'Light' ? 'active' : ''}" type="button" data-color-mode="Dark">
                  <span class="color-mode-preview is-dark" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                  </span>
                  <span class="color-mode-meta">
                    <span class="color-mode-title">Dark</span>
                    <span class="color-mode-sub">Charcoal studio surface</span>
                  </span>
                </button>
                <button class="color-mode-card ${s.colorMode === 'Light' ? 'active' : ''}" type="button" data-color-mode="Light">
                  <span class="color-mode-preview is-light" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>
                  </span>
                  <span class="color-mode-meta">
                    <span class="color-mode-title">Light</span>
                    <span class="color-mode-sub">Crisp daylight canvas</span>
                  </span>
                </button>
              </div>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Accent &amp; Palette</div><div class="setting-desc">Curated studio accent &amp; subtle glow</div></div>
              <div class="theme-swatches">
                <button class="theme-swatch-btn ${s.theme === 'Midnight' ? 'active' : ''}" type="button" data-theme-pick="Midnight"><span class="swatch-dot" style="background:#3b82f6"></span>Midnight</button>
                <button class="theme-swatch-btn ${s.theme === 'Nordic' ? 'active' : ''}" type="button" data-theme-pick="Nordic"><span class="swatch-dot" style="background:#38bdf8"></span>Nordic</button>
                <button class="theme-swatch-btn ${s.theme === 'Emerald' ? 'active' : ''}" type="button" data-theme-pick="Emerald"><span class="swatch-dot" style="background:#10b981"></span>Emerald</button>
                <button class="theme-swatch-btn ${s.theme === 'Amethyst' ? 'active' : ''}" type="button" data-theme-pick="Amethyst"><span class="swatch-dot" style="background:#8b5cf6"></span>Amethyst</button>
              </div>
            </div>`;
        } else if (tab === 'personalization') {
          settingsBody.innerHTML = `
            <div class="setting-row">
              <div>
                <div class="setting-label">دستورهای سفارشی و کنترل حافظه</div>
                <div class="setting-desc">در بک‌اند فعلی API ذخیره و اعمال دستورهای سفارشی یا روشن/خاموش‌کردن حافظه از این صفحه وجود ندارد؛ بنابراین تنظیمات نمایشی و محلی حذف شده‌اند. تاریخچه گفتگوها همچنان از سرویس واقعی حساب دریافت می‌شود.</div>
              </div>
              <span class="status-chip">Not connected</span>
            </div>`;
        } else if (tab === 'environments') {
          settingsBody.innerHTML = `<div class="setting-row"><div><div class="setting-label">محیط‌های محلی متصل نیستند</div><div class="setting-desc">مدیریت Git worktree و اجرای اسکریپت راه‌اندازی هنوز به سرویس دسکتاپ یا بک‌اند این صفحه متصل نشده است؛ تنظیمات نمایشی و فرمان فرضی نمایش داده نمی‌شود.</div></div><span class="status-chip">Unavailable</span></div>`;
        } else if (tab === 'models') {
          settingsBody.innerHTML = `
            <div class="setting-row">
              <div><div class="setting-label">مدل‌ها و ارائه‌دهنده‌ها</div><div class="setting-desc">فهرست زیر مستقیماً از وضعیت سرویس‌های پیکربندی‌شده در بک‌اند دریافت می‌شود؛ انتخاب مدل از منوی مدل کنار کادر پیام انجام می‌شود.</div></div>
              <button class="connector-btn" type="button" id="refreshSettingsModelStatusBtn">به‌روزرسانی</button>
            </div>
            <div id="settingsProviderStatusList" class="subview-grid"><div class="subview-card">در حال دریافت وضعیت واقعی سرویس‌ها…</div></div>`;
          const renderSettingsProviders = () => {
            const host = el('settingsProviderStatusList');
            if (!host) return;
            const providers = window.REPLIK_MODEL_STATUS?.providers;
            host.replaceChildren();
            if (!Array.isArray(providers)) {
              const note = document.createElement('div');
              note.className = 'subview-card';
              note.textContent = typeof Auth !== 'undefined' && Auth.get() ? 'وضعیت واقعی ارائه‌دهنده‌ها هنوز از سرور دریافت نشده است؛ دکمه به‌روزرسانی را بزن.' : 'برای مشاهده مدل‌ها و وضعیت واقعی سرویس‌ها ابتدا وارد حساب شو.';
              host.appendChild(note);
              return;
            }
            providers.forEach(provider => {
              const card = document.createElement('article');
              card.className = 'subview-card';
              const title = document.createElement('div');
              title.className = 'subview-card-title';
              title.textContent = provider.name || provider.id;
              const status = document.createElement('span');
              status.className = 'status-chip';
              status.textContent = modelStatusLabel(provider.status || 'unknown');
              const detail = document.createElement('div');
              detail.className = 'subview-card-desc';
              detail.textContent = provider.message || 'توضیحی از سرور دریافت نشد.';
              const count = document.createElement('div');
              count.className = 'subview-card-desc';
              count.textContent = (Array.isArray(provider.models) ? provider.models.length : 0) + ' مدل گزارش‌شده';
              card.append(title, status, detail, count);
              host.appendChild(card);
            });
          };
          el('refreshSettingsModelStatusBtn')?.addEventListener('click', async () => {
            const button = el('refreshSettingsModelStatusBtn');
            if (button) button.disabled = true;
            await refreshAIModelStatus();
            renderSettingsProviders();
            if (button) button.disabled = false;
          });
          if (window.REPLIK_MODEL_STATUS) renderSettingsProviders();
          else void refreshAIModelStatus().then(renderSettingsProviders);
        } else if (tab === 'approval') {
          settingsBody.innerHTML = `<div class="setting-row"><div><div class="setting-label">موتور اجرای فرمان متصل نیست</div><div class="setting-desc">این صفحه در حال حاضر سرویس اجرای shell یا sandbox کد ندارد. سیاست تأیید، دسترسی شبکه و اجرای فرمان تا اتصال موتور واقعی غیرفعال‌اند.</div></div><span class="status-chip">Unavailable</span></div>`;
        } else if (tab === 'connectors') {
          settingsBody.innerHTML = `<div class="setting-row"><div><div class="setting-label">اتصال خارجی فعال نیست</div><div class="setting-desc">این صفحه هنوز به سرویس‌های GitHub، Linear، Google Drive یا MCP متصل نشده است. هیچ گزینه‌ای تا زمان راه‌اندازی و تأیید اتصال واقعی، متصل نمایش داده نمی‌شود.</div></div><span class="status-chip">Not connected</span></div>`;

        } else if (tab === 'updates') {
          settingsBody.innerHTML = `
            <section class="orbit-settings-card">
              <div class="setting-label">REPLIK Desktop</div>
              <div class="setting-desc">Check for signed releases and install updates without removing the application.</div>
              <div class="setting-row">
                <div><div class="setting-label">Current version</div><div class="setting-desc">The version installed on this computer.</div></div>
                <span class="status-chip" id="replikCurrentVersion">Loading…</span>
              </div>
              <div class="setting-row">
                <div><div class="setting-label">Automatically check for updates</div><div class="setting-desc">Check for a new version when the app starts. Installation always requires your action.</div></div>
                <button class="toggle-switch ${s.autoUpdate ? 'on' : ''}" type="button" data-toggle="autoUpdate" aria-label="Automatically check for updates"><span class="toggle-knob"></span></button>
              </div>
              <div class="setting-row">
                <div><div class="setting-label">Update status</div><div class="setting-desc" id="replikUpdateStatus" role="status">Not checked yet.</div></div>
              </div>
              <div class="orbit-settings-inline">
                <button class="connector-btn" type="button" id="replikCheckUpdatesBtn">Check for updates</button>
                <button class="connector-btn" type="button" id="replikInstallUpdateBtn" disabled hidden>Download and install</button>
              </div>
              <div class="setting-desc" id="replikUpdateNotes" aria-live="polite"></div>
            </section>
            <div class="setting-desc">Updates are verified with the app's signing key before installation. The app will restart to complete an update.</div>`;
          const updateApi = window.__TAURI__?.core;
          const currentVersion = el('replikCurrentVersion');
          const statusNode = el('replikUpdateStatus');
          const notesNode = el('replikUpdateNotes');
          const checkButton = el('replikCheckUpdatesBtn');
          const installButton = el('replikInstallUpdateBtn');
          let availableUpdate = null;
          const getVersion = async () => {
            if (!updateApi?.invoke) throw new Error('Desktop updater is unavailable in this runtime.');
            const version = await updateApi.invoke('get_app_version');
            if (currentVersion) currentVersion.textContent = 'v' + version;
          };
          const checkForUpdates = async () => {
            if (!updateApi?.invoke) throw new Error('Desktop updater is unavailable in this runtime.');
            checkButton.disabled = true;
            statusNode.textContent = state.settings.language === 'Persian' ? 'در حال بررسی نسخه‌های امضاشده…' : 'Checking for signed updates…';
            notesNode.textContent = '';
            installButton.hidden = true;
            installButton.disabled = true;
            try {
              availableUpdate = await updateApi.invoke('check_for_update');
              if (availableUpdate?.version) {
                statusNode.textContent = state.settings.language === 'Persian' ? 'نسخه ' + availableUpdate.version + ' آماده نصب است.' : 'Version ' + availableUpdate.version + ' is available.';
                notesNode.textContent = availableUpdate.notes || 'A new signed version is ready to install.';
                installButton.hidden = false;
                installButton.disabled = false;
              } else {
                statusNode.textContent = state.settings.language === 'Persian' ? 'از آخرین نسخه موجود استفاده می‌کنی.' : 'You are using the latest available version.';
              }
            } catch (error) {
              statusNode.textContent = 'Update check failed: ' + (error?.message || String(error));
            } finally {
              checkButton.disabled = false;
            }
          };
          checkButton?.addEventListener('click', checkForUpdates);
          installButton?.addEventListener('click', async () => {
            if (!availableUpdate || !updateApi?.invoke) return;
            installButton.disabled = true;
            checkButton.disabled = true;
            statusNode.textContent = state.settings.language === 'Persian' ? 'در حال دریافت و بررسی امضای به‌روزرسانی…' : 'Downloading and verifying the update…';
            try {
              await updateApi.invoke('install_update');
              statusNode.textContent = state.settings.language === 'Persian' ? 'به‌روزرسانی نصب شد؛ REPLIK در حال راه‌اندازی مجدد است…' : 'Update installed. REPLIK is restarting…';
            } catch (error) {
              statusNode.textContent = 'Installation failed: ' + (error?.message || String(error));
              installButton.disabled = false;
              checkButton.disabled = false;
            }
          });
          getVersion().catch(error => { if (currentVersion) currentVersion.textContent = 'Unavailable'; if (statusNode) statusNode.textContent = error?.message || String(error); });
          if (s.autoUpdate) checkForUpdates();
        } else if (tab === 'account') {
          settingsBody.innerHTML = `
            <div class="setting-row">
              <div><div class="setting-label">Account profile</div><div class="setting-desc" id="accountProfileStatus">Loading your profile…</div></div>
              <span class="status-chip" id="accountRoleBadge">Checking</span>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Madar API</div><div class="setting-desc" id="backendServiceStatus">در حال بررسی اتصال سرور…</div></div>
              <span class="status-chip" id="backendServiceBadge">Checking</span>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Name</div><div class="setting-desc" id="accountUserName">—</div></div>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Email</div><div class="setting-desc" id="accountUserEmail">—</div></div>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Plan</div><div class="setting-desc" id="accountPlanStatus">در حال دریافت اطلاعات حساب…</div></div>
              <span class="status-chip" id="accountPlanBadge" hidden></span>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Refresh account</div><div class="setting-desc">Load the latest account details from REPLIK.</div></div>
              <button class="connector-btn" type="button" id="accountRefreshBtn">Refresh</button>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">گفتگوهای اخیر</div><div class="setting-desc">دریافت دوباره فهرست گفتگوها از بک‌اند</div></div>
              <button class="connector-btn" type="button" id="refreshRecentsBtn">به‌روزرسانی</button>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Reset settings to defaults</div><div class="setting-desc">Restore default theme, model, and sandbox preferences</div></div>
              <button class="connector-btn" type="button" id="resetSettingsBtn">Reset</button>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Sign out</div><div class="setting-desc">Sign out of this REPLIK desktop session.</div></div>
              <button class="connector-btn" type="button" id="accountLogoutBtn">Sign out</button>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">ORBIT Shortcut</div><div class="setting-desc">Launch live voice + screen-vision HUD</div></div>
              <span class="popover-item-sub">⌃ Space</span>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Quick Search</div><div class="setting-desc">Open command palette</div></div>
              <span class="popover-item-sub">⌘ K</span>
            </div>
            <div class="setting-row">
              <div><div class="setting-label">Toggle Sidebar</div><div class="setting-desc">Collapse or expand navigation</div></div>
              <span class="popover-item-sub">⌘ B</span>
            </div>`;
          const loadAccountProfile = async () => {
            const status = el('accountProfileStatus');
            const name = el('accountUserName');
            const email = el('accountUserEmail');
            const role = el('accountRoleBadge');
            const backendStatus = el('backendServiceStatus');
            const backendBadge = el('backendServiceBadge');
            if (!status || !name || !email || !role) return;
            if (backendStatus && backendBadge) {
              try {
                const root = typeof API_BASE_URL !== 'undefined' && API_BASE_URL.endsWith('/api') ? API_BASE_URL.slice(0, -4) : '';
                if (!root) throw new Error('نشانی API تنظیم نشده است.');
                const healthResponse = await fetch(root + '/health', { cache: 'no-store' });
                const health = await healthResponse.json().catch(() => ({}));
                if (!healthResponse.ok || health.status !== 'ok') throw new Error('پاسخ سلامت سرور معتبر نیست.');
                backendStatus.textContent = 'اتصال به سرویس اصلی Madar برقرار است.';
                backendBadge.textContent = 'Online';
              } catch (healthError) {
                backendStatus.textContent = healthError?.message || 'سرور در دسترس نیست.';
                backendBadge.textContent = 'Offline';
              }
            }
            status.textContent = 'Loading your profile…';
            try {
              if (typeof Auth === 'undefined' || typeof Auth.me !== 'function') throw new Error('Account service is unavailable.');
              const user = await Auth.me();
              if (!user) throw new Error('No active sign-in was found. Sign in again to load your profile.');
              name.textContent = user.name || 'حساب کاربری';
              email.textContent = user.email || '—';
              role.textContent = user.role || '—';
              const plan = el('accountPlanStatus');
              const planBadge = el('accountPlanBadge');
              if (plan) plan.textContent = typeof user.plan === 'string' && user.plan.trim() ? user.plan.trim() : 'اطلاعات طرح در حساب ثبت نشده است.';
              if (planBadge) { planBadge.textContent = typeof user.plan === 'string' ? user.plan : ''; planBadge.hidden = !(typeof user.plan === 'string' && user.plan.trim()); }
              status.textContent = user.isEmailVerified ? 'Account connected · email verified' : 'Account connected';
            } catch (error) {
              status.textContent = error?.message || 'Could not load the account profile.';
              role.textContent = 'Offline';
            }
          };
          el('accountRefreshBtn')?.addEventListener('click', loadAccountProfile);
          el('accountLogoutBtn')?.addEventListener('click', () => {
            if (typeof Auth !== 'undefined' && typeof Auth.logout === 'function') Auth.logout();
            else showToast('Sign-out is unavailable in this runtime.');
          });
          el('refreshRecentsBtn')?.addEventListener('click', async () => {
            const button = el('refreshRecentsBtn');
            if (button) button.disabled = true;
            await refreshReplikRecents();
            if (button) button.disabled = false;
          });
          el('resetSettingsBtn')?.addEventListener('click', () => {
            try { localStorage.removeItem(PREFS_KEY); } catch (_) {}
            applyColorMode('Dark');
            applyTheme('Midnight');
            applyLanguage('English');
            state.model = 'replik';
            state.modelId = modelCatalog.replik.id;
            state.modelLabel = modelCatalog.replik.label;
            state.effort = modelCatalog.replik.provider;
            state.approval = 'Ask for approval';
            syncModelLabels();
            el('approvalLabel').textContent = state.approval;
            renderSettingsBody();
            showToast('Settings restored to defaults');
          });
          loadAccountProfile();
        } else {
          settingsBody.innerHTML = '<div class="setting-desc">Choose a settings section from the sidebar.</div>';
        }

        // ORBIT native controls are available only in the signed desktop runtime.
        const orbitApi = window.REPLIK_ORBIT;
        const orbitStatus = el('orbitSessionStatus');
        const orbitMessage = el('orbitControlMessage');
        const orbitStart = el('orbitStartBtn');
        const orbitPointer = el('orbitPointerBtn');
        const orbitAppControl = el('orbitAppControlBtn');
        const orbitBrowserControl = el('orbitBrowserControlBtn');
        const orbitStop = el('orbitStopBtn');
        const orbitRefresh = el('orbitRefreshBtn');
        const orbitScreenButton = el('orbitScreenPreviewBtn');
        const orbitScreenStatus = el('orbitScreenPreviewStatus');
        const orbitScreenVideo = el('orbitScreenPreviewVideo');
        const orbitTestPointerButton = el('orbitTestPointerBtn');
        if (orbitStatus && orbitMessage && orbitStart && orbitPointer && orbitAppControl && orbitBrowserControl && orbitStop && orbitRefresh) {
          const showOrbitError = (error) => {
            orbitMessage.textContent = error?.message || String(error || 'ORBIT action failed.');
          };
          const refreshOrbitStatus = async () => {
            if (!orbitApi) {
              orbitStatus.textContent = 'Desktop runtime unavailable';
              orbitMessage.textContent = 'Open this workspace in the REPLIK Windows desktop app to use native ORBIT controls.';
              orbitStart.disabled = true;
              orbitPointer.disabled = true;
              orbitAppControl.disabled = true;
              orbitBrowserControl.disabled = true;
              orbitStop.disabled = true;
              if (orbitTestPointerButton) orbitTestPointerButton.disabled = true;
              return;
            }
            try {
              const status = await orbitApi.getStatus();
              orbitStatus.textContent = !status.session_active
                ? 'Session inactive'
                : status.pointer_control
                  ? (status.pointer_owner === 'user' ? 'Mouse control: user' : 'Mouse control: ORBIT')
                  : 'Session active · mouse permission off';
              orbitStart.disabled = !!status.session_active;
              orbitPointer.disabled = !status.session_active;
              orbitAppControl.disabled = !status.session_active;
              orbitAppControl.textContent = status.app_control ? 'Revoke app launching' : 'Enable app launching';
              orbitBrowserControl.disabled = !status.session_active;
              orbitBrowserControl.textContent = status.browser_control ? 'Revoke browser control' : 'Enable browser control';
              orbitPointer.textContent = status.pointer_control ? 'Revoke mouse control' : 'Enable mouse control';
              orbitStop.disabled = !status.session_active && !status.enabled;
              if (orbitTestPointerButton) orbitTestPointerButton.disabled = !status.session_active || !status.pointer_control || !status.screen_preview || !orbitScreenStream;
            } catch (error) {
              orbitStatus.textContent = 'Connection error';
              showOrbitError(error);
            }
          };
          orbitStart?.addEventListener('click', async () => {
            orbitStart.disabled = true;
            try { await orbitApi.startSession(); orbitMessage.textContent = 'ORBIT session started. No capability has been enabled.'; }
            catch (error) { showOrbitError(error); }
            await refreshOrbitStatus();
          });
          orbitAppControl?.addEventListener('click', async () => {
            orbitAppControl.disabled = true;
            try {
              const status = await orbitApi.getStatus();
              if (!status.app_control && !window.confirm('اجازه می‌دهی ORBIT برنامه‌های مجاز ویندوز و نشانی‌های وب را باز کند؟')) {
                orbitMessage.textContent = 'فعال‌سازی اجرای برنامه‌ها لغو شد.';
              } else {
                await orbitApi.setPermission('app_control', !status.app_control);
                saveOrbitPermissionPrefs({ app_control: !status.app_control });
                orbitMessage.textContent = status.app_control ? 'مجوز اجرای برنامه‌ها لغو شد.' : 'مجوز اجرای برنامه‌ها فعال شد؛ فقط برنامه‌های مجاز قابل اجرا هستند.';
              }
            } catch (error) { showOrbitError(error); }
            await refreshOrbitStatus();
          });
          orbitBrowserControl?.addEventListener('click', async () => {
            orbitBrowserControl.disabled = true;
            try {
              const status = await orbitApi.getStatus();
              if (!status.browser_control && !window.confirm('اجازه می‌دهی ORBIT در Chrome اختصاصی خود تب‌ها و عناصر قابل‌مشاهده را بررسی کند و در کادرهای متنی تایپ کند؟ ORBIT بدون تأیید جداگانه هیچ پیامی ارسال یا فرمی را ثبت نمی‌کند. با لغو این مجوز، Chrome اختصاصی ORBIT بسته می‌شود.')) {
                orbitMessage.textContent = 'فعال‌سازی کنترل مرورگر لغو شد.';
              } else {
                if (status.browser_control) orbitBrowserContext = '';
                await orbitApi.setPermission('browser_control', !status.browser_control);
                saveOrbitPermissionPrefs({ browser_control: !status.browser_control });
                orbitMessage.textContent = status.browser_control ? 'مجوز کنترل مرورگر لغو شد.' : 'مجوز کنترل مرورگر فعال شد.';
              }
            } catch (error) { showOrbitError(error); }
            await refreshOrbitStatus();
          });
          orbitPointer?.addEventListener('click', async () => {
            orbitPointer.disabled = true;
            try {
              const status = await orbitApi.getStatus();
              await orbitApi.setPermission('pointer_control', !status.pointer_control);
              saveOrbitPermissionPrefs({ pointer_control: !status.pointer_control });
              orbitMessage.textContent = status.pointer_control ? 'Mouse control permission revoked.' : 'Mouse control explicitly enabled. Move your mouse at any time to take control back.';
            } catch (error) { showOrbitError(error); }
            await refreshOrbitStatus();
          });
          orbitStop?.addEventListener('click', async () => {
            orbitStop.disabled = true;
            try { stopOrbitScreenPreview(); await orbitApi.stopAll(); orbitMessage.textContent = 'Emergency stop completed. All ORBIT permissions are off.'; }
            catch (error) { showOrbitError(error); }
            await refreshOrbitStatus();
          });
          orbitScreenButton?.addEventListener('click', () => {
            if (orbitScreenStream) {
              stopOrbitScreenPreview();
              saveOrbitPermissionPrefs({ screen_preview: false, pointer_control: false });
              return;
            }
            if (!navigator.mediaDevices?.getDisplayMedia) {
              if (orbitScreenStatus) orbitScreenStatus.textContent = 'Screen capture is unavailable in this runtime.';
              return;
            }
            // Launch the native picker synchronously within this click gesture.
            const picker = navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false });
            picker.then(async (stream) => {
              try {
                const session = await orbitApi.getStatus();
                if (!session.session_active) {
                  stream.getTracks().forEach(track => track.stop());
                  if (orbitScreenStatus) orbitScreenStatus.textContent = 'Start an ORBIT session before sharing.';
                  return;
                }
                await orbitApi.setPermission('screen_preview', true);
                saveOrbitPermissionPrefs({ screen_preview: true });
                orbitScreenStream = stream;
                const selectedTrack = stream.getVideoTracks()[0];
                orbitScreenCaptureSurface = selectedTrack?.getSettings?.().displaySurface || null;
                if (orbitScreenVideo) {
                  orbitScreenVideo.srcObject = stream;
                  orbitScreenVideo.hidden = false;
                  await orbitScreenVideo.play().catch(() => {});
                }
                if (orbitScreenStatus) orbitScreenStatus.textContent = 'Screen preview active · one frame per sent message';
                if (orbitScreenButton) orbitScreenButton.textContent = 'Stop screen preview';
                stream.getVideoTracks().forEach(track => track.addEventListener('ended', stopOrbitScreenPreview, { once: true }));
                await refreshOrbitStatus();
              } catch (error) {
                stream.getTracks().forEach(track => track.stop());
                stopOrbitScreenPreview();
                showOrbitError(error);
              }
            }).catch(error => {
              if (orbitScreenStatus) orbitScreenStatus.textContent = error?.name === 'NotAllowedError' ? 'Screen sharing cancelled.' : (error?.message || 'Could not start screen sharing.');
            });
          });
          orbitTestPointerButton?.addEventListener('click', async () => {
            orbitTestPointerButton.disabled = true;
            try {
              const status = await orbitApi.getStatus();
              if (!status.session_active || !status.pointer_control || !status.screen_preview) {
                throw new Error('ابتدا نشست، مجوز موس و اشتراک‌گذاری صفحه کامل نمایشگر را فعال کن.');
              }
              if (!orbitScreenStream || orbitScreenCaptureSurface !== 'monitor') {
                throw new Error('در پنجره اشتراک‌گذاری، گزینه نمایشگر کامل (Entire screen) را انتخاب کن؛ پنجره و تب مرورگر برای کنترل موس پشتیبانی نمی‌شوند.');
              }
              const video = orbitScreenVideo;
              if (!video || !video.videoWidth || !video.videoHeight) throw new Error('تصویر نمایشگر هنوز آماده نیست.');
              const bounds = await orbitApi.getScreenBounds();
              if (bounds.monitor_count !== 1) throw new Error('برای آزمون فعلی فقط یک نمایشگر را متصل نگه دار.');
              if (Math.abs((bounds.width / bounds.height) - (video.videoWidth / video.videoHeight)) > 0.02) {
                throw new Error('ابعاد تصویر اشتراک‌گذاری‌شده با نمایشگر اصلی تطبیق ندارد.');
              }
              orbitMessage.textContent = 'در حال پس‌گرفتن کنترل از ورودی انسانی؛ موس و صفحه‌کلید را رها کن…';
              const deadline = Date.now() + 7000;
              let current = await orbitApi.getStatus();
              while (current.session_active && current.pointer_control && current.pointer_owner !== 'orbit' && Date.now() < deadline) {
                await new Promise(resolve => setTimeout(resolve, 120));
                current = await orbitApi.getStatus();
              }
              if (!current.session_active || !current.pointer_control || current.pointer_owner !== 'orbit') {
                throw new Error('کنترل موس برنگشت. موس و صفحه‌کلید را رها کن و دوباره آزمایش را بزن.');
              }
              await orbitApi.movePointerRelative(500, 500);
              orbitMessage.textContent = 'آزمون موفق بود؛ نشانگر به مرکز نمایشگر منتقل شد.';
              window.REPLIK_ORBIT_HUD?.('آزمون موس موفق بود؛ نشانگر به مرکز نمایشگر رفت.');
            } catch (error) {
              showOrbitError(error);
              window.REPLIK_ORBIT_HUD?.('آزمون موس ناموفق بود: ' + (error?.message || error));
            } finally {
              await refreshOrbitStatus();
            }
          });
          orbitRefresh?.addEventListener('click', refreshOrbitStatus);
          refreshOrbitStatus();
        }

        // Bind dynamic controls inside modal
        settingsBody.querySelectorAll('[data-color-mode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mode = btn.getAttribute('data-color-mode');
            applyColorMode(mode);
            savePrefs();
            renderSettingsBody();
            showToast('Mode: ' + mode);
          });
        });

        settingsBody.querySelectorAll('[data-theme-pick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const name = btn.getAttribute('data-theme-pick');
            applyTheme(name);
            savePrefs();
            renderSettingsBody();
            showToast('Theme: ' + name);
          });
        });

        const mLang = el('modalLangSelect');
        if (mLang) mLang.addEventListener('change', () => {
          applyLanguage(mLang.value);
          savePrefs();
          showToast('Language: ' + mLang.value);
        });

        settingsBody.querySelectorAll('[data-toggle]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-toggle');
            s[key] = !s[key];
            if (key === 'skydiveVision' && state.skydiveActive) {
              mainArea.classList.toggle('skydive-watching', s.skydiveVision);
            }
            savePrefs();
            renderSettingsBody();
          });
        });

        const mEffort = el('modalEffortSelect');
        if (mEffort) mEffort.addEventListener('change', () => {
          state.effort = mEffort.value;
          syncModelLabels();
          savePrefs();
        });

        const mApproval = el('modalApprovalSelect');
        if (mApproval) mApproval.addEventListener('change', () => {
          state.approval = mApproval.value;
          el('approvalLabel').textContent = state.approval;
          savePrefs();
        });
      }

      function openSettingsTab(tab) {
        state.settingsTab = tab || 'general';
        document.querySelectorAll('.settings-tab-btn').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-stab') === state.settingsTab);
        });
        openSettings();
      }

      function openSettings() {
        if (!settingsModal || !settingsBody || !settingsModalTitle) return;
        closeAllDropdowns();
        settingsModal.hidden = false;
        renderSettingsBody();
      }

      el('openSettingsBtn').addEventListener('click', () => openSettingsTab('general'));
      el('closeSettingsBtn').addEventListener('click', () => { settingsModal.hidden = true; });
      settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) settingsModal.hidden = true;
      });

      document.querySelectorAll('.settings-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.settingsTab = btn.getAttribute('data-stab');
          document.querySelectorAll('.settings-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
          renderSettingsBody();
        });
      });

      document.querySelectorAll('[data-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-action');
          closeAllDropdowns();
          if (act === 'open-settings') openSettings();
          if (act === 'new-chat') startNewChat();
          if (act === 'toast') showToast(btn.getAttribute('data-msg'));
        });
      });

      // Global Keyboard Shortcuts
      document.addEventListener('keydown', (e) => {
        const mod = e.metaKey || e.ctrlKey;
        if (e.ctrlKey && e.code === 'Space') {
          e.preventDefault();
          toggleORBIT();
        } else if (mod && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          openSearch();
        } else if (mod && e.key === ',') {
          e.preventDefault();
          openSettings();
        } else if (mod && e.key.toLowerCase() === 'b') {
          e.preventDefault();
          toggleSidebar();
        } else if (mod && e.key.toLowerCase() === 'n') {
          e.preventDefault();
          startNewChat();
        } else if (e.key === 'Escape') {
          settingsModal.hidden = true;
          searchModal.hidden = true;
          closeAllDropdowns();
        }
      });
    })();
  