// Gemini Live session in the browser: mic → Gemini, Gemini audio → speakers, tool calls → progress.
import { GoogleGenAI, Modality } from '../vendor/genai.js';
import { GEMINI_MODEL } from './config.js';
import { buildPrompt, toolDeclarations, kickoff } from './prompt.js';

export class LiveTutor {
  /** getAuth: async () => { apiKey, ephemeral } – own key, or a one-time group token */
  constructor({ getAuth, profile, mode, voice, lang, onEvent }) {
    Object.assign(this, { getAuth, profile, mode, voice, lang, emit: onEvent });
    this.ai = null;
    this.session = null;
    this.handle = null;
    this.closed = false;
    this.reconnecting = false;
    this.sources = [];
    this.playHead = 0;
    this.spoken = ''; // what Yuki has said so far in the current turn
    this.qMarks = []; // audio time at which each "?" of the current turn was reached
    this.muted = false; // rest of this turn's audio is dropped (she was about to give the answer away)
  }

  config() {
    return {
      responseModalities: [Modality.AUDIO],
      systemInstruction: buildPrompt(this.mode, this.profile),
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: this.voice || 'Kore' } } },
      // Only Japanese + the explanation language the student picked – stops the recogniser from "hearing" Turkish, Hindi etc.
      inputAudioTranscription: { languageCodes: ['ja-JP', this.lang === 'de' ? 'de-DE' : 'en-US'] },
      outputAudioTranscription: {},
      tools: [{ functionDeclarations: toolDeclarations }],
      realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 800, prefixPaddingMs: 200 } },
      contextWindowCompression: { slidingWindow: {} },
      sessionResumption: this.handle ? { handle: this.handle } : {},
    };
  }

  async start() {
    this.playCtx = new AudioContext({ sampleRate: 24000 });
    this.micCtx = new AudioContext({ sampleRate: 16000 });
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      this.stop();
      throw new Error('Mikrofon blockiert – bitte im Browser erlauben (Schloss-Symbol neben der Adresse).');
    }
    await this.micCtx.audioWorklet.addModule(new URL('../mic-worklet.js', import.meta.url));
    this.micNode = new AudioWorkletNode(this.micCtx, 'mic-processor');
    this.micCtx.createMediaStreamSource(this.micStream).connect(this.micNode);
    this.micNode.port.onmessage = ({ data }) => {
      this.emit({ type: 'level', peak: data.peak });
      if (!this.session || this.reconnecting) return;
      this.session.sendRealtimeInput({ audio: { data: b64(data.pcm), mimeType: 'audio/pcm;rate=16000' } });
    };

    await this.connect(false);
    this.session.sendClientContent({
      turns: [{ role: 'user', parts: [{ text: kickoff() }] }],
      turnComplete: true,
    });
  }

  async connect(isResume) {
    // A resumed session reuses the client (resuming doesn't consume the one-time token); a fresh one needs new auth.
    if (!this.ai || !isResume || !this.handle) {
      // v1alpha for both own keys and one-time tokens (the live model answers 404 on v1beta).
      const { apiKey } = await this.getAuth();
      this.ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1alpha' } });
    }
    this.session = await this.ai.live.connect({
      model: GEMINI_MODEL,
      config: this.config(),
      callbacks: {
        onopen: () => this.emit({ type: 'status', text: isResume ? 'reconnected' : 'connected' }),
        onmessage: (msg) => this.onMessage(msg),
        onerror: (e) => this.emit({ type: 'error', text: e.message || 'Verbindungsfehler' }),
        onclose: (e) => {
          if (this.closed || this.reconnecting) return;
          if (this.handle) this.reconnect();
          else this.emit({ type: 'closed', text: e?.reason || 'Verbindung beendet' });
        },
      },
    });
  }

  async reconnect() {
    if (this.reconnecting || this.closed) return;
    this.reconnecting = true;
    try {
      try { this.session?.close(); } catch {}
      await this.connect(true);
    } catch (e) {
      this.emit({ type: 'error', text: 'Neu verbinden fehlgeschlagen: ' + e.message });
    } finally {
      this.reconnecting = false;
    }
  }

  onMessage(msg) {
    const sc = msg.serverContent;
    for (const part of sc?.modelTurn?.parts || []) if (part.inlineData?.data && !this.muted) this.play(part.inlineData.data);
    if (sc?.inputTranscription?.text) this.emit({ type: 'you', text: sc.inputTranscription.text });
    if (sc?.outputTranscription?.text) {
      const t = sc.outputTranscription.text;
      // Where in the audio each "?" of this turn ends (≈ audio received so far) – for cutAfterQuestion.
      for (const ch of t) if (ch === '?' || ch === '？') this.qMarks.push(this.playHead);
      this.spoken += t;
      this.emit({ type: 'tutor', text: t });
    }
    if (sc?.interrupted) { this.newTurn(); this.stopPlayback(); this.emit({ type: 'interrupted' }); }
    if (sc?.turnComplete) { this.newTurn(); this.emit({ type: 'turn_complete' }); }
    if (msg.toolCall?.functionCalls?.length) {
      // Has she already ended this turn with a question? Then the result only goes into her context (SILENT):
      // the default WHEN_IDLE would start a NEW turn and she would answer her own question.
      // Otherwise (tool call before she said anything, or after "Nice job.") she is waiting for the result
      // to go on talking. SILENT left her mute until the student said "okay" – so let her continue.
      const scheduling = /[?？][\s"'”’)]*$/.test(this.spoken.trim()) ? 'SILENT' : 'WHEN_IDLE';
      const responses = msg.toolCall.functionCalls.map((fc) => {
        this.emit({ type: 'tool', name: fc.name, args: fc.args || {}, scheduling });
        return { id: fc.id, name: fc.name, scheduling, response: { ok: true } };
      });
      this.session?.sendToolResponse({ functionResponses: responses });
    }
    const upd = msg.sessionResumptionUpdate;
    if (upd?.resumable && upd.newHandle) this.handle = upd.newHandle;
    if (msg.goAway) this.reconnect();
  }

  sendText(text, turnComplete = true) {
    this.session?.sendClientContent({ turns: [{ role: 'user', parts: [{ text }] }], turnComplete });
  }

  play(b64data) {
    const bytes = Uint8Array.from(atob(b64data), (c) => c.charCodeAt(0));
    const pcm = new Int16Array(bytes.buffer);
    const buf = this.playCtx.createBuffer(1, pcm.length, 24000);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
    const src = this.playCtx.createBufferSource();
    src.buffer = buf;
    src.connect(this.playCtx.destination);
    this.playHead = Math.max(this.playHead, this.playCtx.currentTime + 0.03);
    src.start(this.playHead);
    src.when = this.playHead;
    this.playHead += buf.duration;
    this.sources.push(src);
    src.onended = () => (this.sources = this.sources.filter((s) => s !== src));
  }

  newTurn() {
    this.spoken = '';
    this.qMarks = [];
    this.muted = false;
  }

  /**
   * She asked a question and is now saying the answer herself: silence everything after question
   * number n (0-based) of this turn, and drop the rest of this turn's audio. The transcript runs a bit
   * behind the audio, so the cut starts slightly before the mark (may clip the end of the question).
   */
  cutAfterQuestion(n) {
    const mark = this.qMarks[n] ?? this.qMarks[this.qMarks.length - 1];
    const from = (mark ?? this.playCtx.currentTime) - 0.3;
    this.muted = true;
    for (const s of this.sources) {
      if (s.when >= from) { try { s.stop(); } catch {} }
    }
    this.sources = this.sources.filter((s) => s.when < from);
    this.playHead = Math.max(this.playCtx.currentTime, Math.min(this.playHead, from));
  }

  /** Seconds of Yuki's audio still queued to play. */
  playbackLeft() {
    return this.playCtx ? Math.max(0, this.playHead - this.playCtx.currentTime) : 0;
  }

  stopPlayback() {
    this.sources.forEach((s) => { try { s.stop(); } catch {} });
    this.sources = [];
    this.playHead = 0;
  }

  stop() {
    this.closed = true;
    try { this.session?.close(); } catch {}
    this.micStream?.getTracks().forEach((t) => t.stop());
    this.micCtx?.close().catch(() => {});
    this.stopPlayback();
    setTimeout(() => this.playCtx?.close().catch(() => {}), 300);
  }
}

function b64(buffer) {
  const bytes = new Uint8Array(buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
