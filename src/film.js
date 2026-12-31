(function (ZQ) {
  function clipFor(snapshot, outcome) {
    const theme = snapshot.ornament?.id || (['lantern','compass','tsundere', 'obsession', 'ropan'].includes(snapshot.quest.theme)
      ? snapshot.quest.theme : 'custom');
    const failed = outcome === 'failed';
    const name = theme + (failed ? '-fail' : '') + '.mp4';
    const path = 'assets/' + name;
    return {
      url: window.chrome?.runtime?.getURL?.(path) || '../' + path,
      name: 'zeta-' + name,
      label: failed ? '실패 영상' : '성공 영상',
      text: 'zeta에서 만든 이야기 · ' + snapshot.quest.title + (failed ? ' #망제타' : ' #맛제타')
    };
  }

  // Local file pages cannot fetch sibling MP4s. Load only the selected
  // demo clip through a classic script and release the base64 string immediately.
  async function readClip(clip, signal) {
    if (location.protocol !== 'file:') {
      const response = await fetch(clip.url, {signal});
      if (!response.ok) throw Error('MP4 ' + response.status);
      return response.blob();
    }
    const script = document.createElement('script');
    script.src = 'clips/' + clip.url.split('/').pop() + '.js';
    try {
      await new Promise((resolve,reject) => {
        script.onload = resolve;
        script.onerror = reject;
        signal.addEventListener('abort', () => reject(signal.reason), {once:true});
        document.head.append(script);
      });
      const bytes = Uint8Array.from(atob(script.dataset.clip), char => char.charCodeAt(0));
      return new Blob([bytes], {type:'video/mp4'});
    } finally {
      delete script.dataset.clip;
      script.remove();
    }
  }

  // Both buttons use exactly the MP4 played by the viewer. Prepare the File
  // before a tap so the native share sheet keeps its user activation.
  function controls(shell, clip, signal) {
    const save = shell.querySelector('[data-studio=video]');
    const share = shell.querySelector('[data-studio=share]');
    const message = shell.querySelector('[data-studio=message]');
    const url = 'https://zeta-ai.io/';
    let file;
    save.textContent = clip.label + ' 저장';
    share.textContent = '제타 링크 복사';
    save.disabled = share.disabled = true;
    readClip(clip, signal).then(blob => {
        if (signal.aborted || !blob.size) return;
        file = new File([blob], clip.name, {type:'video/mp4'});
        if (navigator.share && navigator.canShare?.({files:[file]})) {
          share.textContent = clip.label + ' 공유';
        }
      }).catch(error => {
        if (!signal.aborted) console.warn('[ZetaQuest]', error);
      }).finally(() => { save.disabled = share.disabled = false; });
    save.onclick = () => {
      const link = document.createElement('a');
      const href = file ? URL.createObjectURL(file) : clip.url;
      link.href = href;
      link.download = clip.name;
      document.body.append(link);
      link.click();
      link.remove();
      if (file) setTimeout(() => URL.revokeObjectURL(href), 30000);
      message.textContent = '저장한 MP4를 채팅이나 게시물에 첨부하세요.';
    };
    share.onclick = async () => {
      try {
        if (file && navigator.share && navigator.canShare?.({files:[file]})) {
          await navigator.share({title:'Zeta Quest',text:clip.text,url,files:[file]});
        } else {
          await navigator.clipboard.writeText(clip.text + ' ' + url);
          message.textContent = '제타 링크 복사 완료 · 영상은 MP4로 저장해 첨부하세요.';
        }
      } catch (error) {
        if (error.name !== 'AbortError') message.textContent = 'MP4 저장 후 첨부해 주세요. ' + url;
      }
    };
  }

  ZQ.film = {clipFor, controls};
})(window.ZetaQuest);
