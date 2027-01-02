/**
 * sound-stage.js
 * Web Audio API 기반 경량 효과음 + 장르·무드 연동 절차적 앰비언트 BGM 신디사이저.
 * 로컬 현악곡과 Web Audio 폴백, API 비용 0원.
 *
 * - romantic (혐관·츤데레): 따뜻한 Fmaj7 로파이 패드
 * - obsession (집착·피폐·질투): 어두운 Cm(maj7) 저역 드론 + 느린 심박 LFO
 * - ropan (로판·빙의·생존): 몽환적인 Gmaj9 에어리 하프 패드
 * - neutral (커스텀·일상): 미니멀 G5 앰비언트 패드
 */
(function (root) {
  'use strict';

  const ZQ = (root.ZetaQuest = root.ZetaQuest || {});

  const MOOD_CHORDS = {
    neutral: { freqs: [196.0, 293.66, 392.0], cutoff: 520, wave: 'sine', gain: 0.022, lfoHz: 0.16 },
    romantic: { freqs: [174.61, 220.0, 261.63, 329.63], cutoff: 780, wave: 'triangle', gain: 0.024, lfoHz: 0.2 },
    obsession: { freqs: [130.81, 155.56, 196.0, 246.94], cutoff: 390, wave: 'sawtooth', gain: 0.013, lfoHz: 0.42 },
    ropan: { freqs: [196.0, 246.94, 293.66, 369.99, 440.0], cutoff: 840, wave: 'sine', gain: 0.022, lfoHz: 0.14 }
  };

  const sceneScores = {"mystery":[38,69,34,65,43,70,33,73,38,76,41,72,40,67,33,64,38,69,34,65,43,70,33,73,38,76,41,72,40,67,33,64,38,69,34,65,43,70,33,73,38,76,41,72,40,67,33,64],"voyage":[38,74,33,73,35,71,31,69,38,66,40,67,31,71,33,73,38,74,33,73,35,71,31,69,38,66,40,67,31,71,33,73,38,74,33,73,35,71,31,69,38,66,40,67,31,71,33,73],"nova":[33,76,29,72,36,67,31,69,33,71,40,67,29,69,31,74,33,76,29,72,36,67,31,69,33,71,40,67,29,69,31,74,33,76,29,72,36,67,31,69,33,71,40,67,29,69,31,74],"stage":[41,69,43,71,40,74,33,72,38,65,43,67,36,71,36,76,41,69,43,71,40,74,33,72,38,65,43,67,36,71,36,76,41,69,43,71,40,74,33,72,38,65,43,67,36,71,36,76],"nocturne":[38,69,34,65,30,64,33,61,38,62,31,67,34,65,33,64,38,69,34,65,30,64,33,61,38,62,31,67,34,65,33,64,38,69,34,65,30,64,33,61,38,62,31,67,34,65,33,64]};
  const tracks = new Map(Object.entries({
    adventure:'adventure', mystery:'mystery', family:'family', comfort:'lantern',
    friends:'friends', rival:'rival', work:'work', repair:'repair', romance:'romance',
    conversation:'custom'
  }));

  // Cue identity follows the actual background track, even under a manual theme override.
  function endingPair(score){
    const id=Object.hasOwn(ZQ.themes.meta,score)?score:'custom';
    return [ZQ.themes.meta[id].label,id+'-win',id+'-loss'];
  }
  ZQ.endingPair=endingPair;

  class SoundStage {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.bgmEnabled = false;
      this.currentMood = 'neutral';
      this.bgmNodes = null;
      this.retiring = new Set();
      const unlock = () => {
        const ctx = this._ensureContext();
        if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
        if (!this.bgmEnabled) return;
        if (!this.ending && this.track?.paused && !this.track.error) this.track.play().catch(() => {});
      };
      for (const event of ['pointerdown','pointerup','keydown','click','touchend']) root.addEventListener(event,unlock,true);
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = root.AudioContext || root.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.bed = this.ctx.createGain();
        this.bed.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setSfxEnabled(enabled) {
      this.sfxEnabled = Boolean(enabled);
    }

    scoreFor({quest, design = 'auto'}) {
      const theme = ['lantern','compass','tsundere','obsession','ropan'].includes(quest.theme) ? quest.theme : 'custom';
      return design === 'auto'
        ? (Object.hasOwn(ZQ.themes.meta,quest.sceneScore) ? quest.sceneScore : tracks.get(quest.origin || quest.id) || theme)
        : Object.hasOwn(ZQ.themes.meta,design) ? design : theme;
    }

    setScene({quest, room, climax, design = "auto"}) {
      const history = room.observations || [];
      const last = history.at(-1);
      // A fading positive observation is not a rejection. Release the arrangement
      // independently of the longer six-reply memory used for the HUD.
      let neutral = 0;
      for (let i = history.length - 1; i >= 0; i--) {
        const cue = history[i];
        if (cue.affection || cue.tension || cue.flutter || cue.trust) break;
        neutral++;
      }
      const sustain = neutral === 0 ? 1 : neutral === 1 ? .55 : 0;
      const setback = last?.affection < 0 && last?.tension > 0;
      const warmth = Math.max(room.known?.affection ? (room.affection-50)/32 : 0,room.known?.flutter ? (room.flutter-12)/38 : 0);
      const pressure = room.known?.tension ? (room.tension-20)/43 : 0;
      let aiWarmth = 0, aiPressure = 0;
      if (Array.isArray(room.aiStats) && room.aiStats.length) {
        for (const s of room.aiStats) {
          if (/긴장|위험|위기|살기|공포|경계|압박|의심|거리감|소동|집착|기싸움/.test(s.label)) aiPressure = Math.max(aiPressure, (s.value - 25) / 55);
          else if (/호감|설렘|신뢰|온기|안도|친밀|진심|인정|여유|호응|몰입|사기|분위기/.test(s.label)) aiWarmth = Math.max(aiWarmth, (s.value - 45) / 40);
        }
      }
      this.intensity = Math.max(sustain * Math.max(0,Math.min(1,pressure + (setback ? .35 : 0))), Math.max(0,Math.min(1,aiPressure)));
      const recentWarmth = history.slice(-2).some(cue=>cue.affection>0 || cue.flutter>0);
      this.warmth = Math.max(recentWarmth ? sustain * Math.max(0,Math.min(1,warmth)) : 0, aiPressure < .6 ? Math.max(0,Math.min(1,aiWarmth)) : 0);
      // A confirmed excerpt may color this turn only. Never infer mood from task completion.
      if(room.musicCue==='release'){this.intensity=0;this.warmth=0;}
      if(room.musicCue==='tense'){this.intensity=Math.max(.72,this.intensity);this.warmth=0;}
      if(room.musicCue==='warm' && !setback && this.intensity<.55)this.warmth=Math.max(.64,this.warmth);
      const theme = ['lantern','compass','tsundere','obsession','ropan'].includes(quest.theme) ? quest.theme : 'custom';
      this.level = room.status !== 'active' ? .38 : climax ? .48 : .34;
      const score = this.scoreFor({quest, design});
      const changed = score !== this.score;
      this.score = score;
      this.cues = endingPair(score);
      this.theme = theme;
      this.currentMood = theme === 'tsundere' ? 'romantic' : theme === 'custom' ? 'neutral' : theme;
      if (this.bgmEnabled && changed) this._startBgm(this.currentMood);
      if (this.track) {
        if (!this.ending) this._fade(this.track, this.level);
        this._balance(this.track);
        this._shape(this.track);
      }
    }

    // The playing recording is the clock. Re-read it on every scheduling pass
    // so pauses, loop boundaries and background tab throttling cannot accumulate drift.
    async _arrange(track, score) {
      const bank=ZQ.orchestra, notes=bank && (sceneScores[score] || bank.scores[score]);
      if(!notes) return;
      const ctx=this._ensureContext();
      if(!ctx) return;
      try {
        this.samples ||= Promise.all(Object.values(bank.sounds).map(data=>
          ctx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)));
        const [violin,cello,bow]=await this.samples;
        if(track!==this.track) return;
        const bus=ctx.createGain();
        bus.gain.value=0;
        bus.connect(this.bed);
        const parts=[violin,cello,bow,null].map(()=>{
          const gain=ctx.createGain();
          gain.gain.value=0;
          gain.connect(bus);
          return gain;
        });
        track.parts=parts;
        track.bus=bus;
        this._balance(track);
        function note(i,buffer,rate,start,duration,amplitude,attack){
          const source=buffer?ctx.createBufferSource():ctx.createOscillator();
          if(buffer){source.buffer=buffer;source.playbackRate.value=rate;}
          else {
            source.frequency.setValueAtTime(78,start);
            source.frequency.exponentialRampToValueAtTime(36,start+.16);
          }
          const env=ctx.createGain();
          env.gain.setValueAtTime(0,start);
          env.gain.linearRampToValueAtTime(amplitude,start+attack);
          env.gain.linearRampToValueAtTime(amplitude*.88,start+duration*(buffer ? .66 : .28));
          env.gain.linearRampToValueAtTime(0,start+duration);
          source.connect(env).connect(parts[i]);
          source.start(start);
          source.stop(start+duration);
        }
        let last=-1,position=-1;
        const schedule=()=>{
          if(track!==this.track || !Number.isFinite(track.duration) || track.paused || ctx.state!=='running')return;
          const step=track.duration/96, pos=track.currentTime;
          if(pos<position-.1) last=-1;
          position=pos;
          const tick=Math.ceil((pos-.035)/step);
          if(tick<=last || tick>=96 || tick*step-pos>.16) return;
          last=tick;
          const when=ctx.currentTime+Math.max(.01,tick*step-pos);
          const pair=2*Math.floor(tick/4);
          const high=440/442*2**((notes[pair+1]-69)/12);
          if(tick%4===0){
            note(0,violin,high,when,step*4.24,.37,.35);
            note(1,cello,2**((notes[pair]-36)/12),when,step*4.12,.34,.21);
            note(3,null,1,when,.20,.10,.02);
            note(3,null,1,when+.21,.17,.062,.017);
          }
          note(2,bow,high,when,step*.93,tick%2 ? .21 : .34,.014);
        };
        track.clock=setInterval(schedule,50);
        schedule();
      } catch(error) { console.warn('Zeta Quest orchestration unavailable',error.name); }
    }

    _balance(track) {
      if(!track?.parts) return;
      const now=this.ctx.currentTime;
      const v=this.intensity, w=this.warmth;
      const levels=[w*(1-v*.9),v,Math.max(0,(v-.45)/.55),v];
      track.parts.forEach((part,i)=>part.gain.setTargetAtTime(levels[i],now,.53));
      track.bus.gain.setTargetAtTime(this.ending ? 0 : this.level,now,.24);
    }

    async playEnding(outcome, score = this.score) {
      if(!this.bgmEnabled || !['cleared','failed'].includes(outcome))return;
      this.stopEnding(false);
      const ctx=this._ensureContext();
      if(!ctx)return;
      const targetScore=score || this.score;
      const pair=endingPair(targetScore);
      const name='end-'+pair[outcome==='cleared'?1:2];
      const clip=this.ending={name};
      // File previews play directly. The extension also routes strings and echo through bed.
      this.bed.gain.cancelScheduledValues(ctx.currentTime);
      this.bed.gain.setValueAtTime(0,ctx.currentTime);
      for(const old of [...this.retiring]){
        clearInterval(old.fade);
        old.pause();
        old.volume=0;
        old.bus?.disconnect();
        old.mix?.pulse.stop();
        old.mix?.output.disconnect();
        this.retiring.delete(old);
      }
      if(this.track){
        clearInterval(this.track.fade);
        this.track.pause();
        this.track.volume=0;
      }
      try {
        this.endings ||= {};
        this.endings[name] ||= (async()=>{
          const path='assets/'+name+'.mp3';
          const bytes=location.protocol==='file:' && ZQ.localEndings
            ? Uint8Array.from(atob(ZQ.localEndings[name]),c=>c.charCodeAt(0)).buffer
            : await (await fetch(root.chrome?.runtime?.getURL?.(path) || '../'+path)).arrayBuffer();
          return ctx.decodeAudioData(bytes);
        })();
        const buffer=await this.endings[name];
        if(this.ending!==clip)return;
        const source=ctx.createBufferSource();
        const gain=ctx.createGain();
        source.buffer=buffer;
        source.connect(gain).connect(ctx.destination);
        // Keep perceived level close to the selected recording (integrated LUFS).
        const trimDb={friends:-6,rival:-4,lantern:-3.5,compass:-1.5,'obsession-win':3,'voyage-loss':3};
        const db=trimDb[name.slice(4)] ?? trimDb[targetScore] ?? 0;
        gain.gain.value=.38*10**(db/20);
        Object.assign(clip,{source,gain,started:ctx.currentTime});
        source.onended=()=>{if(this.ending===clip)this.stopEnding();};
        source.start();
      }catch(error){
        delete this.endings[name];
        if(this.ending!==clip)return;
        this.stopEnding();
        if(outcome==='cleared')this.playClear();else this.playFail();
      }
    }

    stopEnding(resume=true) {
      const clip=this.ending;
      if(!clip)return;
      this.ending=null;
      if(clip.source){
        clip.source.onended=null;
        clip.source.stop();
        clip.gain.disconnect();
      }
      if(!resume)return;
      const now=this.ctx.currentTime;
      this.bed.gain.cancelScheduledValues(now);
      this.bed.gain.setValueAtTime(this.bed.gain.value,now);
      this.bed.gain.setTargetAtTime(1,now,.15);
      if(this.bgmEnabled && this.track){
        this.track.play().catch(()=>{});
        this._fade(this.track,this.level);
        this._balance(this.track);
      }
    }

    _shape(track) {
      const mix = track.mix;
      if (!mix) return;
      const now = this.ctx.currentTime;
      const smooth = (param, value) => {
        param.cancelScheduledValues(now);
        param.setTargetAtTime(value, now, .82);
      };
      smooth(mix.low.gain, this.intensity * 4);
      smooth(mix.high.gain, this.warmth * 3 - this.intensity);
      smooth(mix.echo.gain, .03 + this.warmth * .13);
      smooth(mix.depth.gain, .075 * this.intensity);
      smooth(mix.pulse.frequency, 2.4 + 1.2 * this.intensity);
    }

    _connectTrack(track) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const source = ctx.createMediaElementSource(track);
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 240;
      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 2400;
      const output = ctx.createGain();
      const delay = ctx.createDelay();
      delay.delayTime.value = .115;
      const echo = ctx.createGain();
      echo.gain.value = 0;
      const pulse = ctx.createOscillator();
      const depth = ctx.createGain();
      depth.gain.value = 0;
      pulse.connect(depth).connect(output.gain);
      pulse.start();
      source.connect(low).connect(high).connect(output).connect(this.bed);
      high.connect(delay).connect(echo).connect(output);
      track.mix = {low,high,echo,pulse,depth,output};
      this._shape(track);
    }

    _fade(track, target, duration = 650) {
      clearInterval(track.fade);
      if(!target)this.retiring.add(track);
      const start = track.volume;
      const startTime = performance.now();
      track.fade = setInterval(() => {
        const t = Math.min(1, (performance.now() - startTime) / duration);
        track.volume = start + (target - start) * t;
        if (t >= 1) {
          clearInterval(track.fade);
          if (!target) {
            this.retiring.delete(track);
            track.pause();
            track.bus?.disconnect();
            track.mix?.pulse.stop();
            track.mix?.output.disconnect();
          }
        }
      }, 30);
    }

    setBgmEnabled(enabled) {
      if (this.bgmEnabled === Boolean(enabled)) return;
      this.bgmEnabled = Boolean(enabled);
      if (this.bgmEnabled) {
        this._startBgm(this.currentMood);
      } else {
        this._stopBgm();
      }
    }

    setMood(mood) {
      const normalized = MOOD_CHORDS[mood] ? mood : 'neutral';
      if (normalized === this.currentMood) return;
      this.currentMood = normalized;
      if (this.bgmEnabled) {
        this._startBgm(normalized);
      }
    }

    playSignal(tone = 'neutral') {
      if (!this.sfxEnabled) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const freqMap = {
        affection: 587.33, // D5
        obsession: 277.18, // C#4 (dark tension)
        trust: 523.25,     // C5
        neutral: 440.0     // A4
      };
      const baseFreq = freqMap[tone] || 440;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone === 'obsession' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(
        tone === 'obsession' ? baseFreq * 0.94 : baseFreq * 1.12,
        now + 0.16
      );

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    prepareSocketHit(theme,failed) {
      const sound = theme==='tsundere' ? (failed?'silk':'gold')
        : theme==='ropan' || (theme==='obsession' && failed) ? 'gold' : 'crystal';
      const path = 'assets/hit-'+sound+'.mp3';
      const hit = new Audio(root.chrome?.runtime?.getURL?.(path) || '../'+path);
      hit.preload = 'auto';
      hit.volume = sound==='silk' ? .44 : .79;
      hit.preservesPitch = false;
      hit.playbackRate = failed ? .85 : 1;
      this.socketHit = hit;
    }

    playSocketHit() {
      if (!this.sfxEnabled || !this.socketHit) return;
      this.socketHit.play().catch(()=>{});
    }

    playClear() {
      if (!this.sfxEnabled) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.085;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.075, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.56);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.6);
      });
    }

    playFail() {
      if (!this.sfxEnabled) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [392.0, 311.13];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.14;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.055, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    }

    /**
     * 클리어 직전 임계점("한 마디만 더!") 진입 시 심장 박동(두근-두근) 저역 타격음
     */
    playClimaxHeartbeat() {
      if (!this.sfxEnabled) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      [0, 0.22, 0.78, 1.0].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + offset;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 78 : 64, start);
        osc.frequency.exponentialRampToValueAtTime(36, start + 0.16);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(idx % 2 === 0 ? 0.14 : 0.095, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.2);
      });
    }

    _startBgm(mood) {
      const hadTrack = Boolean(this.track);
      this._stopBgm(true);
      if (this.score) {
        const path = 'assets/' + this.score + '.mp3';
        const track = new Audio();
        track.preload = 'auto';
        this.track = track;
        if (location.protocol !== 'file:') {
          track.crossOrigin = 'anonymous';
          this._connectTrack(track);
        }
        track.src = root.chrome?.runtime?.getURL?.(path) || '../' + path;
        track.loop = true;
        track.volume = 0;
        const play = () => track.play().then(() => {
          if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
        }).catch(error => {
          if (this.track !== track) return;
          if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
            this._fade(track, 0);
            this.track = null;
            this._startPad(mood);
          }
        });
        if(!this.ending)play();
        this._arrange(track,this.score);
        if(!this.ending)this._fade(track, this.level, hadTrack ? 650 : 260);
        return;
      }
      this._startPad(mood);
    }

    _startPad(mood) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const preset = MOOD_CHORDS[mood] || MOOD_CHORDS.neutral;
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(preset.gain, now + 1.2);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(preset.cutoff, now);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(preset.lfoHz, now);
      lfoGain.gain.setValueAtTime(110, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(now);

      const oscs = preset.freqs.map((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = preset.wave;
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((i % 2 === 0 ? 1 : -1) * 4, now);
        osc.connect(filter);
        osc.start(now);
        return osc;
      });

      filter.connect(masterGain);
      masterGain.connect(this.bed);

      this.bgmNodes = { oscs, lfo, masterGain };
    }

    _stopBgm(keepEnding=false) {
      if(!keepEnding)this.stopEnding();
      clearInterval(this.track?.clock);
      this.track?.bus?.gain.setTargetAtTime(0,this.ctx.currentTime,.12);
      if (this.track) {
        this._fade(this.track, 0);
        this.track = null;
      }
      if (!this.bgmNodes || !this.ctx) return;
      const { oscs, lfo, masterGain } = this.bgmNodes;
      const now = this.ctx.currentTime;
      try {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        setTimeout(() => {
          oscs.forEach((o) => {
            try { o.stop(); } catch (_) {}
          });
          try { lfo.stop(); } catch (_) {}
        }, 500);
      } catch (_) {}
      this.bgmNodes = null;
    }
  }

  ZQ.SoundStage = SoundStage;
})(typeof window !== 'undefined' ? window : globalThis);
