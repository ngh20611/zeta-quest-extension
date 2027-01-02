/**
 * dom-adapter.js
 * 제타 웹(zeta-ai.io) DOM 감시 어댑터.
 *
 * 핵심 책임:
 * 1) SPA 라우팅 변화 감지 -> 채팅방 ID(roomId) 자동 추출
 * 2) MutationObserver + 1000ms 디바운스로 AI 스트리밍 응답 완료 시점만 1턴으로 정확히 감지
 * 3) 유저 말풍선 vs AI 캐릭터 말풍선 분리 (속성 -> 레이아웃 정렬 휴리스틱 폴백)
 * 4) 초기 로드 시 이미 화면에 있던 기존 메시지는 중복 카운트하지 않고 최근 맥락 추천에만 활용
 */
(function (root) {
  'use strict';

  const ZQ = (root.ZetaQuest = root.ZetaQuest || {});

  const DEBOUNCE_MS = 1000;


  // 제타 웹 및 로컬 샌드박스에서 메시지 컨테이너를 찾기 위한 다중 셀렉터
  const MESSAGE_SELECTORS = [
    '[data-zq-role]',
    '[data-message-role]',
    '[data-role="assistant"], [data-role="user"]',
    '[data-message-id],[data-chat-message-id],[data-message-author-role]',
    '[data-item-index],[data-index][data-known-size]',
    'main article',
    '[class*="message"], [class*="Message"], [class*="chat-bubble"], [class*="ChatBubble"]'
  ];

  function extractRoomId(locationObj = root.location) {
    try {
      const path = (locationObj && locationObj.pathname) || '/';
      const query = new URLSearchParams(locationObj.search);
      for (const name of ['chatId','chatRoomId','roomId','conversationId','plotId','characterId']) {
        const value = query.get(name);
        if (value && /^[a-z0-9_-]{1,128}$/i.test(value)) return name+'_'+value;
      }
      const segments = path.split('/').filter(Boolean);
      // 예: /ko/chats/abc123 -> chats_abc123
      if (segments.length >= 2) {
        return segments.slice(-2).join('_').replace(/[^a-zA-Z0-9_-]/g, '');
      }
      return segments[0] || 'home';
    } catch (_) {
      return 'default';
    }
  }

  const overlays='dialog,[role="dialog"],[role="listbox"],[role="menu"],[aria-modal="true"],[data-profile-picker]';
  function isInsideIgnoredArea(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.closest('#zeta-quest-root,'+overlays)) return true;
    if (el.closest('header, nav, footer, form, textarea, input, button')) return true;
    return false;
  }

  function extractCleanText(el) {
    if (!el) return '';
    // 버튼 라벨(복사, 재생성 등)을 제외한 본문 텍스트 추출
    const clone = el.cloneNode(true);
    clone.querySelectorAll('button, svg, time, [role=button], [aria-hidden="true"],'+overlays).forEach((n) => n.remove());
    const text=(clone.textContent || '').replace(/\s+/g, ' ').trim();
    if(text.length<90 && ZQ.sceneGoals.profileSetup(text) &&
       /^(?:추천|공동|공용|내 |나의 |사용할 |대화|채팅|프로필|이 대화)/.test(text) &&
       !/했다|했다며|하자고|했어|며 |더니/.test(text))return '';
    return text;
  }

  /**
   * 말풍선 요소가 유저인지 AI인지 판별한다.
   * 1순위: 명시적 role 속성 (샌드박스 및 semantic markup)
   * 2순위: 클래스명 힌트 (user / mine / self vs assistant / bot / character)
   * 3순위: 화면 레이아웃 정렬 휴리스틱 (오른쪽 정렬 = 유저, 왼쪽 정렬 = AI)
   */
  function classifyBubbleRole(el) {
    const explicit =
      el.getAttribute('data-zq-role') ||
      el.getAttribute('data-message-role') ||
      el.getAttribute('data-message-author-role') ||
      el.getAttribute('data-role') ||
      '';

    if (/^(ai|assistant|bot|character)$/i.test(explicit)) return 'ai';
    if (/^(user|human|me|self)$/i.test(explicit)) return 'user';

    const cls = `${el.className || ''} ${el.parentElement?.className || ''}`.toLowerCase();
    if (/(^|[\s_-])(user|my-message|mine|outgoing|right)([\s_-]|$)/.test(cls)) return 'user';
    if (/(^|[\s_-])(assistant|bot|character|incoming|ai-message|left)([\s_-]|$)/.test(cls)) return 'ai';

    // 레이아웃 정렬 휴리스틱
    try {
      const style = root.getComputedStyle(el);
      const parentStyle = el.parentElement ? root.getComputedStyle(el.parentElement) : null;
      if (style.alignSelf === 'flex-end' || (parentStyle && parentStyle.justifyContent === 'flex-end')) {
        return 'user';
      }
      const rect = el.getBoundingClientRect();
      const parentRect = el.parentElement ? el.parentElement.getBoundingClientRect() : null;
      if (parentRect && parentRect.width > 300 && rect.width < parentRect.width * 0.78) {
        const bubbleCenter = rect.left + rect.width / 2;
        const containerCenter = parentRect.left + parentRect.width / 2;
        if (bubbleCenter > containerCenter + 48) return 'user';
      }
    } catch (_) {}

    return 'ai';
  }

  class DomAdapter {
    constructor({ onUserTurn, onAiTurn, onRoomChange, onContext }) {
      this.onContext = onContext;
      this.onUserTurn = onUserTurn;
      this.onAiTurn = onAiTurn;
      this.onRoomChange = onRoomChange;
      this.observer = null;
      this.debounceTimer = null;
      this.routeTimer = null;

      this.currentRoomId = extractRoomId();
      this.catalogue = this.isCatalogue();
      this.lastCommittedAiFingerprint = '';
      this.lastUserText = '';
      this.initialized = false;
      this.frameReplies = null;
      try {
        const cached = JSON.parse(root.sessionStorage?.getItem('zq_last_profile') || 'null');
        if (cached && Date.now() - cached.at < 60000 && !this.isProfile() && !this.catalogue) {
          this.profileHint = cached.description || '';
          this.workId = cached.id || '';
          root.sessionStorage?.removeItem('zq_last_profile');
        }
      } catch (_) {}
    }

    isCatalogue() {
      return !/\/profile\/?$/i.test(location.pathname) && /(^|\.)zeta-ai\.io$/.test(location.hostname) &&
        !/\/(chats?|chatrooms?|rooms?|conversations?|plots?|characters?|stories|play|talk)\//i.test(location.pathname) &&
        !document.querySelector('textarea,[contenteditable="true"],[data-message-role],[data-zq-role]') &&
        !new URLSearchParams(location.search).has('chatId');
    }

    isProfile() {
      if(!/(^|\.)zeta-ai\.io$/.test(location.hostname))return false;
      if(/\/profile\/?$/i.test(location.pathname))return true;
      if(/\/(chats?|rooms?|chatrooms?|conversations?)\//i.test(location.pathname) || document.querySelector('[data-message-role],[role=log]'))return false;
      return /\/(plots|characters|stories)\//.test(location.pathname) &&
        !document.querySelector('textarea,[contenteditable=true]') &&
        /(?:이어서\s*)?대화하기|대화 시작|추천 대화 프로필/.test((document.querySelector('main')||document.body).innerText);
    }

    description() {
      if(this.isCatalogue())return '';
      const title=document.title.replace(/\s*[-|·]\s*(제타|zeta).*$/i,'').trim();
      if(this.isProfile()){
        const content=(document.querySelector('main')||document.body).innerText;
        const section=content.split(/(?:^|\n)\s*(?:소개|세계관)\s*\n/).slice(1).join('\n');
        const details=section.split(/\n\s*(?:댓글|추천 작품|추천 캐릭터|추천 대화 프로필|대화 프로필 선택|이어[서 ]*대화하기|대화 시작하기)\s*(?:\n|$)/)[0];
        const heading=content.split(/추천 대화 프로필|댓글|설정집|\n\s*소개\s*\n/)[0];
        return [title,heading.slice(0,220),details.slice(0,12000)||document.querySelector('meta[name="description"]')?.content?.slice(0,300)].filter(Boolean).join(' ');
      }
      if(location.hostname.endsWith('zeta-ai.io')){
        const header=document.querySelector('main h1,header h1,[data-character-name]')?.textContent || '';
        return [title,header.slice(0,80),this.profileHint||''].join(' ').trim();
      }
      return '';
    }

    _checkRoute() {
      const id = extractRoomId();
      const catalogue = this.isCatalogue();
      if (id === this.currentRoomId && catalogue === this.catalogue) return false;
      this.catalogue = catalogue;
      const previous = this.lastProfile;
      this.currentRoomId = id;
      if (this.isProfile()) {
        this.workId = '';
        this.profileHint = '';
      } else if (previous) {
        this.workId = this.profileId || '';
        this.profileHint = previous;
        this.lastProfile = '';
        try { root.sessionStorage?.removeItem('zq_last_profile'); } catch (_) {}
      } else if (!this.catalogue) {
        this.workId = '';
        this.profileHint = '';
      }
      clearTimeout(this.debounceTimer);
      this.debounceTimer=null;
      this.draft=null;
      this.awaitingReply=false;
      this.lastUserNode=this.pendingNode=null;
      this.frameReplies=null;
      this._baselineExistingMessages();
      this.lastContext = '';
      this.onRoomChange?.(id, [], this.description());
      this._scheduleScan();
      return true;
    }

    _syncContext(rows) {
      if (this.isCatalogue()) return;
      const description = this.description();
      if (this.isProfile()){
        this.lastProfile = description;
        this.profileId = this.currentRoomId;
        try { root.sessionStorage?.setItem('zq_last_profile', JSON.stringify({id:this.currentRoomId,description,at:Date.now()})); } catch (_) {}
      }
      const replies = rows ? rows.filter(b=>b.role==='ai').slice(-16).map(b=>b.text) : this.getRecentTexts(16);
      const key = JSON.stringify([description,replies]);
      if (key === this.lastContext) return;
      this.lastContext = key;
      this.onContext?.(replies,description);
    }

    _rememberSend(event){
      if(this.isCatalogue() || this.isProfile()){
        if(event.type==='click')setTimeout(()=>this._checkRoute(),40);
        return;
      }
      if(this._checkRoute())return;
      const editor='textarea,[contenteditable="true"],[role="textbox"],input[type="text"]';
      if(event.type==='keydown' && (event.key!=='Enter'||event.isComposing||event.shiftKey||event.repeat))return;
      const target=event.target;
      if(!target?.closest || target.closest('#zeta-quest-root,header,nav,[role="dialog"]'))return;
      const btn=target.closest('button,[role=button]');
      if(event.type==='click' && !btn)return;
      const field=target.closest(editor) || (target.closest('form')||target.parentElement?.parentElement)?.querySelector(editor)
        || (event.type==='submit'||/전송|보내기|send/i.test(btn?.getAttribute('aria-label')||'') ? document.querySelector(editor):null);
      if(!field || field.closest('header,nav,[role="dialog"]'))return;
      const value=(field.value ?? field.innerText ?? '').replace(/\s+/g,' ').trim();
      if(!value || value.length>12000)return;
      this.draft={text:value,time:Date.now(),count:this._collectBubbles().filter(b=>b.text===value).length};
    }

    _checkMessages(){
      if(this._checkRoute() || this.isCatalogue())return;
      if(this.isProfile()){this._syncContext();return;}
      if(this.draft && Date.now()-this.draft.time>30000)this.draft=null;
      const rows=this._collectBubbles();
      const user=rows.findLast(b=>b.role==='user');
      const end=rows.at(-1);
      if(!end){this._syncContext();return;}
      if(!this.awaitingReply && user){
        const sent=this.draft && user.text===this.draft.text && (user.node!==this.lastUserNode || rows.filter(b=>b.text===user.text).length>this.draft.count);
        const appended=user.node!==this.lastUserNode && (this.lastNode?.isConnected &&
          (this.lastNode.compareDocumentPosition(user.node)&4)) && (end===user || !this.live);
        if(sent || appended || (!this.live && end===user && !this.lastNode)){
          this.awaitingReply=true;
          this.lastUserText=user.text;
          this.pendingNode=user.node;
          this.draft=null;
          this.onUserTurn?.(user.text);
        }
      }
      if(!this.awaitingReply){
        // A new route may have mounted its complete history before the baseline scan.
        if(!this.lastContext || end.node!==this.lastNode || end.text!==this.lastEndText || this.live){
          this._syncContext(rows);
          this._baselineExistingMessages(rows);
        }
        return;
      }
      const index=rows.findLastIndex(b=>b.role==='user' && (b.node===this.pendingNode || b.text===this.lastUserText));
      if(index<0)return;
      const tail=rows.slice(index+1);
      if(!tail.length || tail.some(b=>b.role!=='ai'))return;
      const text=tail.map(b=>b.text).join('\n');
      if(!text || /^[. …]+$/.test(text))return;
      const streaming=document.querySelector('[data-streaming="true"],[aria-label*="생성 중지"],[aria-label*="응답 중지"],[aria-label*="Stop generating"]');
      if(streaming || this.currentReply!==text){
        this.currentReply=text;
        this.changedAt=Date.now();
        return;
      }
      if(Date.now()-this.changedAt<DEBOUNCE_MS)return;
      const userText=this.lastUserText;
      this._baselineExistingMessages();
      this.onAiTurn?.({aiText:text,userText});
    }

    start() {
      this.live=/(^|\.)zeta-ai\.io$/.test(location.hostname);
      this._baselineExistingMessages();
      this._syncContext();
      this.capture=e=>this._rememberSend(e);
      for(const type of ['keydown','click','submit']) document.addEventListener(type,this.capture,true);
      this.onPopState=()=>this._checkRoute();
      root.addEventListener('popstate',this.onPopState);
      this.onFrameMessage = (event) => {
        if (event.origin !== 'https://frame.pingpong.ai' || event.data?.source !== 'zeta-quest-frame') return;
        if (this.isCatalogue() || this.isProfile()) return;
        const data = event.data;
        if (data.type === 'context' && Array.isArray(data.replies) && data.replies.length) {
          this.frameReplies = data.replies;
          this._syncContext();
        } else if (data.type === 'user_turn' && typeof data.text === 'string') {
          this.onUserTurn?.(data.text);
        } else if (data.type === 'ai_turn' && typeof data.aiText === 'string') {
          if (Array.isArray(data.replies) && data.replies.length) this.frameReplies = data.replies;
          this.onAiTurn?.({ aiText: data.aiText, userText: data.userText || '' });
        }
      };
      root.addEventListener('message', this.onFrameMessage);
      this._pingFrame();
      this.observer = new MutationObserver(mutations=>{
        if(this._checkRoute() || this.isCatalogue())return;
        if(mutations.some(m=>!isInsideIgnoredArea(m.target.nodeType===1?m.target:m.target.parentElement)))this._scheduleScan();
      });
      this.observer.observe(document.body,{childList:true,subtree:true,characterData:true});
      this.routeTimer=setInterval(()=>{
        if(this._checkRoute())return;
        if(!this.frameReplies)this._pingFrame();
        if(this.awaitingReply || this.draft || this.isProfile() || (!this.lastNode && !this.frameReplies))this._checkMessages();
      },250);
    }

    _pingFrame() {
      const frame = document.querySelector('iframe[src*="frame.pingpong.ai"]');
      try { frame?.contentWindow?.postMessage({ source: 'zeta-quest-host', type: 'ping' }, 'https://frame.pingpong.ai'); } catch (_) {}
    }

    stop() {
      for(const type of ['keydown','click','submit'])document.removeEventListener(type,this.capture,true);
      if (this.onPopState) root.removeEventListener('popstate', this.onPopState);
      if (this.onFrameMessage) root.removeEventListener('message', this.onFrameMessage);
      if (this.observer) this.observer.disconnect();
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      if (this.routeTimer) clearInterval(this.routeTimer);
    }

    getCurrentRoomId() {
      return this.currentRoomId;
    }

    getRecentTexts(limit = 4) {
      if (this.frameReplies?.length) return this.frameReplies.slice(-limit);
      const bubbles = this._collectBubbles();
      return bubbles.filter(b=>b.role==='ai').slice(-limit).map((b) => b.text);
    }

    _collectBubbles(){
      if(this.isCatalogue() || this.isProfile())return [];
      const scope=document.querySelector('[role=log]') || document.querySelector('main') || document.body;
      const expected=this.awaitingReply?this.lastUserText:this.draft?.text;
      for(const selector of MESSAGE_SELECTORS){
        const nodes=Array.from(scope.querySelectorAll(selector)).filter(n=>!isInsideIgnoredArea(n) && n.getClientRects().length);
        const rows=[];
        for(const node of nodes.slice(-100)){
          if(node.querySelector(selector))continue;
          const text=extractCleanText(node);
          if(!text)continue;
          const match=expected && !this.pendingNode?.isConnected && text.replace(/\s/g,'')===expected.replace(/\s/g,'') && !node.matches('[data-message-role="assistant"],[data-role="assistant"],[data-zq-role="ai"]');
          const role=match || node===this.pendingNode ? 'user' : classifyBubbleRole(node);
          rows.push({node,text:match?expected:text,role});
        }
        if(expected && !rows.some(b=>b.role==='user' && b.text===expected))continue;
        if(rows.length && (selector===MESSAGE_SELECTORS[0] || rows.some(b=>b.role==='user') || (!expected && selector!==MESSAGE_SELECTORS[MESSAGE_SELECTORS.length-1])))return rows;
        if(rows.length && !this.live && !location.hostname.endsWith('zeta-ai.io'))return rows;
      }
      // Classless chat UIs: match the submitted text in rendered content only.
      // Never treat the composer, menu, prompt chips or the extension as replies.
      if(!/\/(rooms?|chats?|chatrooms?|conversations?|play|talk)\//i.test(location.pathname) && !document.querySelector('textarea,[contenteditable=true],[role=textbox],input[placeholder*="입력"]'))return [];
      const blocks=scope.querySelectorAll('p,li,blockquote,div,span,em,i,strong,[dir=auto]');
      const rows=[];
      for(const node of Array.from(blocks).slice(-600)){
        if(isInsideIgnoredArea(node) || node.closest('aside,[role=dialog],[role=button],[role=textbox],[contenteditable],a,[hidden],[aria-hidden=true],#zeta-cinematic-root'))continue;
        if(!Array.from(node.childNodes).some(n=>n.nodeType===3 && n.textContent.trim()))continue;
        if(!node.getClientRects().length)continue;
        const text=extractCleanText(node);
        if(!text || /^(답변은 모두 AI가 생성한 내용이에요[.]?|첫 장면 없이 시작|복사|다시 생성|수정|삭제|더보기|전송|보내기|제타|추천 답변|\d+:\d+)$/.test(text))continue;
        if(rows.at(-1)?.node.contains(node))continue;
        let role=classifyBubbleRole(node);
        const match=expected && !this.pendingNode?.isConnected && text.replace(/\s/g,'')===expected.replace(/\s/g,'');
        if(match || this.pendingNode===node || this.lastUserNode===node)role='user';
        rows.push({node,role,text:match?expected:text});
      }
      return rows;
    }

    _baselineExistingMessages(rows=this._collectBubbles()){
      this.lastNode=rows.at(-1)?.node;
      this.lastEndText=rows.at(-1)?.text;
      const user=rows.findLast(b=>b.role==='user');
      this.lastUserNode=user?.node;
      this.lastUserText=user?.text || '';
      this.awaitingReply=false;
      this.pendingNode=null;
      this.currentReply='';
      this.changedAt=0;
    }

    _scheduleScan(){
      if(this.debounceTimer)return;
      this.debounceTimer=setTimeout(()=>{
        this.debounceTimer=null;
        this._checkMessages();
      },this.lastNode ? 90 : 25);
    }
  }

  ZQ.DomAdapter = DomAdapter;
  ZQ.extractRoomId = extractRoomId;
})(typeof window !== 'undefined' ? window : globalThis);
