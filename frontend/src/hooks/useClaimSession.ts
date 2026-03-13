import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CapturedImage,
  ClaimProgress,
  SessionState,
  ToolCall,
  WSIncomingMessage,
} from '../types';

const WS_URL = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws/claim-session`;

const AUDIO_CAPTURE_RATE = 16000;
const AUDIO_PLAYBACK_RATE = 24000;
const VIDEO_CAPTURE_INTERVAL = 1000; // 1 FPS
const AUDIO_CHUNK_INTERVAL = 250; // send audio every 250ms

let idCounter = 0;
function nextId(prefix: string) {
  return `${prefix}_${Date.now()}_${++idCounter}`;
}

const IMAGE_TYPE_MAP: Record<string, CapturedImage['type']> = {
  annotated_image_base64: 'annotated',
  repair_image_base64: 'repair',
  infographic_base64: 'infographic',
  image: 'capture',
};

const IMAGE_LABEL_MAP: Record<string, string> = {
  annotated_image_base64: 'Annotated Damage',
  repair_image_base64: 'Repair Visualization',
  infographic_base64: 'Cost Estimate',
  image: 'Photo Capture',
};

function inferProgress(toolCalls: ToolCall[]): ClaimProgress {
  const tools = toolCalls.map((tc) => tc.tool);
  const hasResult = (t: string) => toolCalls.some((tc) => tc.tool === t && tc.result);
  return {
    identityVerified: tools.includes('policy_lookup') || tools.includes('verify_identity'),
    lossTypeIdentified: tools.includes('transfer_to_agent') || tools.includes('damage_assessment'),
    damageDocumented: tools.includes('photo_capture') || tools.includes('annotate_damage') || tools.includes('damage_assessment'),
    weatherVerified: tools.includes('verify_weather_conditions'),
    fraudAnalyzed: tools.includes('calculate_fraud_risk_score') || tools.includes('analyze_narrative_consistency'),
    estimateGenerated: hasResult('estimate_repair') || tools.includes('estimate_repair'),
    triageDecided: tools.includes('triage_claim_decision'),
    summaryConfirmed: tools.includes('generate_adjuster_brief') || tools.includes('send_summary'),
    fnolSubmitted: hasResult('submit_fnol') || tools.includes('submit_fnol'),
  };
}

const INITIAL_PROGRESS: ClaimProgress = {
  identityVerified: false,
  lossTypeIdentified: false,
  damageDocumented: false,
  weatherVerified: false,
  fraudAnalyzed: false,
  estimateGenerated: false,
  triageDecided: false,
  summaryConfirmed: false,
  fnolSubmitted: false,
};

export function useClaimSession() {
  const [state, setState] = useState<SessionState>({
    connected: false,
    recording: false,
    thinking: false,
    sessionId: null,
    currentAgent: 'Intake',
    transcripts: [],
    toolCalls: [],
    images: [],
    claimProgress: { ...INITIAL_PROGRESS },
    sessionStartTime: null,
    agentTransferFlash: false,
    captureFlash: false,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const videoIntervalRef = useRef<number | null>(null);
  const audioQueueRef = useRef<Float32Array[]>([]);
  const isPlayingRef = useRef(false);
  const micMutedRef = useRef(false);
  const cameraOnRef = useRef(true);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);

  // Play queued audio buffers
  const playNextAudio = useCallback(() => {
    if (audioQueueRef.current.length === 0) {
      isPlayingRef.current = false;
      return;
    }
    isPlayingRef.current = true;
    const samples = audioQueueRef.current.shift()!;

    if (!playbackContextRef.current) {
      playbackContextRef.current = new AudioContext({ sampleRate: AUDIO_PLAYBACK_RATE });
    }
    const ctx = playbackContextRef.current;
    const buffer = ctx.createBuffer(1, samples.length, AUDIO_PLAYBACK_RATE);
    buffer.getChannelData(0).set(samples);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => playNextAudio();
    source.start();
  }, []);

  const enqueueAudio = useCallback(
    (pcmData: ArrayBuffer) => {
      // Cap queue size to prevent memory issues
      if (audioQueueRef.current.length > 50) return;
      const int16 = new Int16Array(pcmData);
      const float32 = new Float32Array(int16.length);
      for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768;
      }
      audioQueueRef.current.push(float32);
      if (!isPlayingRef.current) {
        playNextAudio();
      }
    },
    [playNextAudio]
  );

  const handleWSMessage = useCallback(
    (event: MessageEvent) => {
      if (event.data instanceof Blob) {
        event.data.arrayBuffer().then((buf) => enqueueAudio(buf));
        return;
      }
      if (event.data instanceof ArrayBuffer) {
        enqueueAudio(event.data);
        return;
      }

      try {
        const msg: WSIncomingMessage = JSON.parse(event.data);

        switch (msg.type) {
          case 'session_start':
            setState((s) => ({
              ...s,
              sessionId: msg.session_id,
              currentAgent: msg.agent || 'Intake',
              sessionStartTime: Date.now(),
            }));
            break;

          case 'thinking':
            setState((s) => ({ ...s, thinking: msg.status }));
            break;

          case 'transcript':
            setState((s) => ({
              ...s,
              thinking: false,
              transcripts: [
                ...s.transcripts,
                {
                  id: nextId('msg'),
                  role: msg.role,
                  text: msg.text,
                  agent: msg.role === 'agent' ? s.currentAgent : undefined,
                  timestamp: Date.now(),
                },
              ],
            }));
            break;

          case 'tool_call': {
            const isPhotoTool = ['photo_capture', 'annotate_damage', 'damage_assessment'].includes(msg.tool);
            setState((s) => {
              const tc: ToolCall = {
                id: nextId('tc'),
                tool: msg.tool,
                args: msg.args,
                timestamp: Date.now(),
              };
              const newCalls = [...s.toolCalls, tc];
              return {
                ...s,
                toolCalls: newCalls,
                claimProgress: inferProgress(newCalls),
                captureFlash: isPhotoTool ? true : s.captureFlash,
              };
            });
            if (isPhotoTool) {
              setTimeout(() => {
                setState((s) => ({ ...s, captureFlash: false }));
              }, 1500);
            }
            break;
          }

          case 'tool_result': {
            setState((s) => {
              // Attach result to the most recent matching tool_call
              const newCalls = [...s.toolCalls];
              for (let i = newCalls.length - 1; i >= 0; i--) {
                if (newCalls[i].tool === msg.tool && !newCalls[i].result) {
                  newCalls[i] = {
                    ...newCalls[i],
                    result: { tool: msg.tool, result: msg.result, timestamp: Date.now() },
                  };
                  break;
                }
              }

              // Also extract images from result (fallback for tools that embed images)
              const newImages: CapturedImage[] = [];
              const r = msg.result as Record<string, unknown>;
              for (const [key, imgType] of Object.entries(IMAGE_TYPE_MAP)) {
                const val = r[key];
                if (val && typeof val === 'string' && (val as string).length > 100) {
                  const imgData = val as string;
                  newImages.push({
                    id: nextId('img'),
                    src: imgData.startsWith('data:') ? imgData : `data:image/jpeg;base64,${imgData}`,
                    label: IMAGE_LABEL_MAP[key] || msg.tool,
                    timestamp: Date.now(),
                    type: imgType,
                  });
                }
              }

              return {
                ...s,
                toolCalls: newCalls,
                claimProgress: inferProgress(newCalls),
                images: [...s.images, ...newImages],
              };
            });
            break;
          }

          case 'image': {
            // Dedicated image message from backend
            const imgType = IMAGE_TYPE_MAP[msg.key] || 'capture';
            const label = IMAGE_LABEL_MAP[msg.key] || msg.tool;
            setState((s) => ({
              ...s,
              images: [
                ...s.images,
                {
                  id: nextId('img'),
                  src: msg.data.startsWith('data:') ? msg.data : `data:image/jpeg;base64,${msg.data}`,
                  label,
                  timestamp: Date.now(),
                  type: imgType,
                },
              ],
            }));
            break;
          }

          case 'agent_transfer':
            setState((s) => ({
              ...s,
              currentAgent: msg.to,
              agentTransferFlash: true,
              transcripts: [
                ...s.transcripts,
                {
                  id: nextId('transfer'),
                  role: 'agent',
                  text: `Transferring to ${msg.to}...`,
                  agent: msg.to,
                  timestamp: Date.now(),
                },
              ],
            }));
            setTimeout(() => {
              setState((s) => ({ ...s, agentTransferFlash: false }));
            }, 1000);
            break;

          case 'turn_complete':
            setState((s) => ({ ...s, thinking: false }));
            break;
        }
      } catch {
        // ignore non-JSON text messages
      }
    },
    [enqueueAudio]
  );

  // Start audio capture
  const startAudioCapture = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        sampleRate: AUDIO_CAPTURE_RATE,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    mediaStreamRef.current = stream;

    const ctx = new AudioContext({ sampleRate: AUDIO_CAPTURE_RATE });
    audioContextRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);

    const bufferSize = 4096;
    const processor = ctx.createScriptProcessor(bufferSize, 1, 1);
    processorRef.current = processor;

    let audioBuffer: Int16Array[] = [];
    let lastSendTime = Date.now();

    processor.onaudioprocess = (e: AudioProcessingEvent) => {
      if (micMutedRef.current) return;
      const input = e.inputBuffer.getChannelData(0);
      const int16 = new Int16Array(input.length);
      for (let i = 0; i < input.length; i++) {
        const s = Math.max(-1, Math.min(1, input[i]));
        int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      audioBuffer.push(int16);

      const now = Date.now();
      if (now - lastSendTime >= AUDIO_CHUNK_INTERVAL && wsRef.current?.readyState === WebSocket.OPEN) {
        const totalLen = audioBuffer.reduce((sum, b) => sum + b.length, 0);
        const merged = new Int16Array(totalLen);
        let offset = 0;
        for (const b of audioBuffer) {
          merged.set(b, offset);
          offset += b.length;
        }
        wsRef.current.send(merged.buffer);
        audioBuffer = [];
        lastSendTime = now;
      }
    };

    source.connect(processor);
    processor.connect(ctx.destination);
  }, []);

  // Start video capture
  const startVideoCapture = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'environment' },
    });
    videoStreamRef.current = stream;

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
      canvasRef.current.width = 640;
      canvasRef.current.height = 480;
    }

    videoIntervalRef.current = window.setInterval(() => {
      if (!cameraOnRef.current || !videoRef.current || !canvasRef.current) return;
      if (wsRef.current?.readyState !== WebSocket.OPEN) return;

      const canvas = canvasRef.current;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;
      ctx2d.drawImage(videoRef.current, 0, 0, 640, 480);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
      const base64 = dataUrl.split(',')[1];
      wsRef.current.send(JSON.stringify({ type: 'video', data: base64 }));
    }, VIDEO_CAPTURE_INTERVAL);
  }, []);

  // Connect to WebSocket and start session
  const startSession = useCallback(async () => {
    setState((s) => ({
      ...s,
      connected: false,
      recording: false,
      thinking: false,
      sessionId: null,
      transcripts: [],
      toolCalls: [],
      images: [],
      claimProgress: { ...INITIAL_PROGRESS },
      sessionStartTime: null,
      agentTransferFlash: false,
      captureFlash: false,
    }));

    const ws = new WebSocket(WS_URL);
    ws.binaryType = 'arraybuffer';
    wsRef.current = ws;

    ws.onopen = async () => {
      setState((s) => ({ ...s, connected: true, recording: true }));
      try {
        await startAudioCapture();
      } catch (err) {
        console.warn('Microphone access denied:', err);
      }
      try {
        await startVideoCapture();
      } catch (err) {
        console.warn('Camera access denied:', err);
      }
    };

    ws.onmessage = handleWSMessage;

    ws.onclose = () => {
      setState((s) => ({ ...s, connected: false, recording: false, thinking: false }));
      cleanup();
    };

    ws.onerror = () => {
      setState((s) => ({ ...s, connected: false, recording: false, thinking: false }));
    };
  }, [startAudioCapture, startVideoCapture, handleWSMessage]);

  const cleanup = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((t) => t.stop());
      videoStreamRef.current = null;
    }
    if (videoIntervalRef.current) {
      clearInterval(videoIntervalRef.current);
      videoIntervalRef.current = null;
    }
    audioQueueRef.current = [];
    isPlayingRef.current = false;
  }, []);

  const endSession = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'end' }));
      wsRef.current.close();
    }
    cleanup();
    setState((s) => ({ ...s, connected: false, recording: false, thinking: false }));
  }, [cleanup]);

  const sendText = useCallback((text: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'text', text }));
    }
  }, []);

  const sendUploadedImage = useCallback((base64Data: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'upload_image', data: base64Data }));
    }
  }, []);

  const toggleMic = useCallback(() => {
    micMutedRef.current = !micMutedRef.current;
    setMicMuted(micMutedRef.current);
  }, []);

  const toggleCamera = useCallback(() => {
    cameraOnRef.current = !cameraOnRef.current;
    setCameraOn(cameraOnRef.current);
    if (videoStreamRef.current) {
      videoStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = cameraOnRef.current;
      });
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      cleanup();
    };
  }, [cleanup]);

  return {
    state,
    videoRef,
    micMuted,
    cameraOn,
    startSession,
    endSession,
    sendText,
    sendUploadedImage,
    toggleMic,
    toggleCamera,
  };
}
