import { useEffect, useMemo, useRef, useState } from "react";
import {
  // ── Audio/Video ──────────────────────────────────────────────────
  RoomAudioRenderer,
  // ── Room state ──────────────────────────────────────────────────
  useConnectionState,
  useRoomInfo,
  useParticipants,
  // ── Voice assistant ─────────────────────────────────────────────
  useVoiceAssistant,
  VoiceAssistantControlBar,
  // ── Tracks ──────────────────────────────────────────────────────
  useTracks,
  // ── Data / transcript ───────────────────────────────────────────
  useTranscriptions,
  // ── Layout ──────────────────────────────────────────────────────
  GridLayout,
  CarouselLayout,
  FocusLayoutContainer,
  FocusLayout,
  ParticipantTile,
  LayoutContextProvider,
  useCreateLayoutContext,
  type LayoutContextType,
  // ── Controls ────────────────────────────────────────────────────
  TrackToggle,
  MediaDeviceMenu,
  DisconnectButton,
  // ── UI helpers ──────────────────────────────────────────────────
  Chat,
  StartAudio,
  ConnectionStateToast,
  RoomName,
} from "@livekit/components-react";
import { ConnectionState, Track } from "livekit-client";
import { type TrackReferenceOrPlaceholder } from "@livekit/components-react";

import { Button } from "@/components/ui/button";
import {
  LayoutGrid,
  Focus,
  MessageSquare,
  FileText,
  X,
  Copy,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface InterviewRoomProps {
  username: string;
  interviewToken: string;
  participantIdentity: string;
  onDisconnect: () => void;
}

interface PinMessage {
  msg: "set_pin" | "clear_pin";
  trackReference?: TrackReferenceOrPlaceholder;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60)
    .toString()
    .padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function useAutoScrollRef(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [dep]);
  return ref;
}

// ─── Custom Layout Context with Pin State ──────────────────────────────────────
function useLayoutContextWithPin() {
  const layoutContext = useCreateLayoutContext();
  const [pinnedTrackRef, setPinnedTrackRef] =
    useState<TrackReferenceOrPlaceholder | null>(null);

  // Override the layout context's pin dispatcher to use our state
  const enhancedContext = useMemo((): LayoutContextType => {
    return {
      ...layoutContext,
      pin: {
        dispatch: (msg: PinMessage) => {
          if (msg.msg === "set_pin" && msg.trackReference) {
            setPinnedTrackRef(msg.trackReference);
          } else if (msg.msg === "clear_pin") {
            setPinnedTrackRef(null);
          }
        },
      },
    };
  }, [layoutContext]);

  return { context: enhancedContext, pinnedTrack: pinnedTrackRef };
}

// ─── Constants ────────────────────────────────────────────────────────────────

type SidePanel = "chat" | "transcript" | null;
type VideoLayout = "grid" | "focus";

const SIDE_PANEL_KEY = "ir_active_side_panel";
const SAVE_BATCH_TURNS = 2;
const TURN_STABLE_DEBOUNCE_MS = 1200;
const PERSIST_BACKOFF_MS = 15000;

// ─── Main Component ───────────────────────────────────────────────────────────

const EMPTY_TRANSCRIPTIONS: readonly never[] = [];

export const InterviewRoom: React.FC<InterviewRoomProps> = ({
  username,
  interviewToken,
  participantIdentity,
  onDisconnect,
}) => {
  void username;

  const connectionState = useConnectionState();
  const { agent } = useVoiceAssistant();

  const transcriptionsRaw = useTranscriptions?.() ?? EMPTY_TRANSCRIPTIONS;
  const participants = useParticipants();
  const roomInfo = useRoomInfo();

  // ── Tracks ──────────────────────────────────────────────────────────────
  const videoTracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );

  // ── Layout state ─────────────────────────────────────────────────────────
  const [videoLayout, setVideoLayout] = useState<VideoLayout>("grid");
  const [duration, setDuration] = useState(0);
  const startTimeRef = useRef<number>(new Date().getTime());

  // ── Focus layout with proper pin state ────────────────────────────────────
  const { context: layoutContext, pinnedTrack } = useLayoutContextWithPin();
  const focusTrack = pinnedTrack || videoTracks[0];
  const carouselTracks = useMemo(
    () =>
      videoTracks.filter(
        (track) =>
          !focusTrack ||
          track.participant.identity !== focusTrack.participant.identity,
      ),
    [videoTracks, focusTrack],
  );

  const [sidePanel, setSidePanel] = useState<SidePanel>(() => {
    const stored = window.localStorage.getItem(SIDE_PANEL_KEY);
    if (stored === "chat" || stored === "transcript") return stored;
    return "transcript";
  });

  const transcriptEntries = useMemo(
    () =>
      transcriptionsRaw
        ? transcriptionsRaw.filter((e) => e.text.trim().length > 0)
        : [],
    [transcriptionsRaw],
  );

  const [persistedTranscript, setPersistedTranscript] = useState<
    Array<{ id: string; speaker: string; text: string }>
  >([]);

  const persistTimersRef = useRef<Map<string, number>>(new Map());
  const latestByStreamRef = useRef<Map<string, string>>(new Map());
  const queuedByStreamRef = useRef<Map<string, string>>(new Map());
  const pendingTurnsRef = useRef<
    Array<{
      speaker: string;
      text: string;
      participant_identity: string;
      source: string;
    }>
  >([]);
  const persistBackoffUntilRef = useRef(0);
  const flushPendingRef = useRef<(() => void) | null>(null);

  // ── Fetch persisted transcript ───────────────────────────────────────────
  useEffect(() => {
    if (!interviewToken) return;
    let cancelled = false;
    const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
    void fetch(
      `${apiUrl}/interview/${encodeURIComponent(interviewToken)}/transcript`,
    )
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          items?: Array<{ id: number; speaker: string; text: string }>;
        };
        if (cancelled) return;
        const next = (data.items ?? []).map((item) => ({
          id: `db-${item.id}`,
          speaker: item.speaker,
          text: item.text,
        }));
        setPersistedTranscript(next);
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [interviewToken]);

  // ── Persist side-panel preference ───────────────────────────────────────
  useEffect(() => {
    if (sidePanel) window.localStorage.setItem(SIDE_PANEL_KEY, sidePanel);
    else window.localStorage.removeItem(SIDE_PANEL_KEY);
  }, [sidePanel]);

  // ── Live transcript → backend ────────────────────────────────────────────
  useEffect(() => {
    if (!interviewToken) return;
    const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

    const BATCH_CHUNK_SIZE = 50;

    const flushPending = (force = false) => {
      if (!force && pendingTurnsRef.current.length < SAVE_BATCH_TURNS) return;
      if (Date.now() < persistBackoffUntilRef.current) return;
      const payload = pendingTurnsRef.current.slice();
      if (!payload.length) return;
      pendingTurnsRef.current = [];

      // Send in chunks of 50 to avoid oversized single requests
      const chunks: (typeof payload)[] = [];
      for (let i = 0; i < payload.length; i += BATCH_CHUNK_SIZE) {
        chunks.push(payload.slice(i, i + BATCH_CHUNK_SIZE));
      }

      for (const chunk of chunks) {
        void fetch(
          `${apiUrl}/interview/${encodeURIComponent(interviewToken)}/transcript/batch`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: chunk }),
          },
        ).catch(() => {
          pendingTurnsRef.current = [...chunk, ...pendingTurnsRef.current];
          persistBackoffUntilRef.current = Date.now() + PERSIST_BACKOFF_MS;
        });
      }
    };
    flushPendingRef.current = () => flushPending(true);

    for (const entry of transcriptEntries) {
      const speaker = entry.participantInfo.identity || "Speaker";
      const text = entry.text.trim();
      if (!text) continue;
      const streamKey = `${speaker}|${entry.streamInfo.id}`;
      latestByStreamRef.current.set(streamKey, text);
      const existing = persistTimersRef.current.get(streamKey);
      if (existing) window.clearTimeout(existing);
      const timeoutId = window.setTimeout(() => {
        if (Date.now() < persistBackoffUntilRef.current) return;
        const stableText = latestByStreamRef.current.get(streamKey)?.trim();
        if (!stableText) return;
        if (queuedByStreamRef.current.get(streamKey) === stableText) return;
        queuedByStreamRef.current.set(streamKey, stableText);
        pendingTurnsRef.current.push({
          speaker,
          text: stableText,
          participant_identity:
            entry.participantInfo.identity || participantIdentity || "unknown",
          source: "live",
        });
        flushPending();
      }, TURN_STABLE_DEBOUNCE_MS);
      persistTimersRef.current.set(streamKey, timeoutId);
    }
    return () => {
      flushPending(true);
    };
  }, [interviewToken, participantIdentity, transcriptEntries]);

  useEffect(() => {
    const timers = persistTimersRef.current;
    return () => {
      for (const id of timers.values()) window.clearTimeout(id);
      timers.clear();
      flushPendingRef.current?.();
    };
  }, []);

  // Flush pending transcript turns when the user closes or refreshes the tab.
  // The unmount flush above can fire with a stale token after disconnect,
  // so beforeunload fires while the page is still live and token is valid.
  useEffect(() => {
    const handleBeforeUnload = () => {
      flushPendingRef.current?.();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // ── Session timer ────────────────────────────────────────────────────────
  useEffect(() => {
    const interval = setInterval(
      () => setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000)),
      1000,
    );
    return () => clearInterval(interval);
  }, []);

  // ── Disconnect listener ──────────────────────────────────────────────────
  useEffect(() => {
    if (connectionState === ConnectionState.Disconnected) {
      flushPendingRef.current?.();
      onDisconnect();
    }
  }, [connectionState, onDisconnect]);

  // ── Merge transcript ─────────────────────────────────────────────────────
  const mergedTranscriptItems = useMemo(() => {
    const allItems = [
      ...persistedTranscript,
      ...transcriptEntries.map((e, i) => ({
        id: `live-${e.streamInfo.id}-${i}`,
        speaker: e.participantInfo.identity || "Speaker",
        text: e.text.trim(),
      })),
    ].filter((item) => item.text.length > 0);

    const merged: typeof allItems = [];
    for (const item of allItems) {
      const prev = merged[merged.length - 1];
      if (prev && prev.speaker === item.speaker) {
        const next = item.text.trim();
        if (!next) continue;
        if (next.startsWith(prev.text)) {
          // STT is extending the same turn — take the longer version
          prev.text = next;
        } else if (
          next.length > prev.text.length &&
          !prev.text.startsWith(next)
        ) {
          // New text is longer and not a prefix of what we have — keep longest
          prev.text = next;
        }
        // Otherwise keep prev.text — it is already equal or longer
      } else {
        merged.push({ ...item });
      }
    }
    return merged;
  }, [persistedTranscript, transcriptEntries]);

  const transcriptScrollRef = useAutoScrollRef(mergedTranscriptItems.length);
  const hasAgent = Boolean(agent);
  const togglePanel = (panel: SidePanel) => {
    setSidePanel((prev) => (prev === panel ? null : panel));
  };

  // ── Loading state ────────────────────────────────────────────────────────
  if (connectionState !== ConnectionState.Connected) {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center bg-background/80"
        role="status"
        aria-live="polite"
      >
        <div
          className="w-8 h-8 border-4 border-muted-foreground border-t-primary rounded-full animate-spin"
          aria-hidden="true"
        />
        <p className="ml-4 text-foreground">Joining interview…</p>
      </div>
    );
  }

  return (
    <div
      className="w-full h-screen flex flex-col bg-background text-foreground"
      data-lk-theme="default"
    >
      {/* Agent joining indicator */}
      {!hasAgent && (
        <div
          className="fixed top-[72px] left-1/2 -translate-x-1/2 z-50 bg-card rounded-lg px-4 py-2 flex items-center gap-2 border border-border shadow-md"
          role="status"
          aria-live="polite"
        >
          <div
            className="w-4 h-4 border-2 border-transparent border-t-primary rounded-full animate-spin"
            aria-hidden="true"
          />
          <span className="text-sm">AI Interviewer joining…</span>
        </div>
      )}

      <RoomAudioRenderer />
      <ConnectionStateToast />
      <StartAudio
        className="fixed bottom-20 left-4 z-50 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground shadow"
        label="Click to enable audio"
      />

      {/* ── Header ── */}
      <header className="h-14 shrink-0 bg-card border-b border-border flex items-center justify-between px-4 z-10 gap-2">
        {/* Left: room info */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-foreground shrink-0">
            Interview
          </span>

          {/* Room Name */}
          {roomInfo.name && (
            <RoomName className="text-xs text-muted-foreground border border-border rounded px-1.5 py-0.5 font-mono truncate max-w-[120px]" />
          )}

          {/* Session Duration */}
          <span
            className="text-muted-foreground text-sm font-mono shrink-0"
            aria-label="Session duration"
          >
            {formatDuration(duration)}
          </span>

          {/* Participant Count */}
          <span className="text-xs text-muted-foreground shrink-0">
            {participants.length} in room
          </span>
        </div>

        {/* Center: mic visualizer + agent status */}
        <div className="flex items-center gap-3">
          {/* Microphone Activity Visualizer - COMMENTED OUT */}
          {/* {localMicTrack && (
            <div className="w-16 h-5" aria-label="Microphone activity">
              <BarVisualizer
                trackRef={localMicTrack}
                barCount={5}
                className="h-full"
              />
            </div>
          )} */}

          {/* TrackMutedIndicator — shows mic mute state in header - COMMENTED OUT */}
          {/* {localMicTrack && (
            <TrackMutedIndicator
              trackRef={localMicTrack}
              className="text-muted-foreground"
            />
          )} */}

          {/* Agent Speaking Status (Speaking/Listening indicator) - COMMENTED OUT */}
          {/* {agent && <AgentSpeakingBadge agentParticipant={agent} />} */}

          {/* Agent State Badge - COMMENTED OUT */}
          {/* {hasAgent && (
            <Badge variant="outline" className="text-xs capitalize">
              {agentState}
            </Badge>
          )} */}

          {/* Connection Quality Badge - COMMENTED OUT (using individual badges on tiles) */}
          {/* <ConnectionQualityBadge /> */}
        </div>

        {/* Right: panel toggles + layout toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Layout toggle: grid ↔ focus */}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setVideoLayout((l) => (l === "grid" ? "focus" : "grid"))
            }
            aria-label="Toggle layout"
            title={
              videoLayout === "grid"
                ? "Switch to focus layout"
                : "Switch to grid layout"
            }
            className="h-9 w-9 p-0"
          >
            {videoLayout === "grid" ? (
              <LayoutGrid size={18} />
            ) : (
              <Focus size={18} />
            )}
          </Button>

          {/* Chat button - TOGGLING ENABLED, visual state indicator REMOVED */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => togglePanel("chat")}
              className="h-9 w-9 p-0"
              aria-label="Open chat"
            >
              <MessageSquare size={18} />
            </Button>
            {/* Unread badge - COMMENTED OUT */}
            {/* {unreadCount > 0 && sidePanel !== "chat" && (
              <span className="absolute -top-1.5 -right-1.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount}
              </span>
            )} */}
          </div>

          {/* Transcript button - TOGGLING ENABLED, visual state indicator REMOVED */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => togglePanel("transcript")}
            className="h-9 w-9 p-0"
            aria-label="Open transcript"
          >
            <FileText size={18} />
          </Button>

          {/* Whiteboard button - COMMENTED OUT */}
          {/* <Button
            variant="outline"
            size="sm"
            onClick={() => togglePanel("whiteboard")}
          >
            🎨
          </Button> */}
        </div>
      </header>

      <LayoutContextProvider value={layoutContext}>
        <main className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* ── Video area ── */}
          <div className="flex-1 min-w-0 min-h-0 p-3 flex flex-col gap-2">
            {videoLayout === "grid" ? (
              /* ✅ Standard grid layout */
              <GridLayout tracks={videoTracks} style={{ height: "100%" }}>
                <ParticipantTile />
              </GridLayout>
            ) : (
              /* ✅ Focus layout — large main tile + carousel strip */
              <FocusLayoutContainer style={{ height: "100%" }}>
                <CarouselLayout
                  tracks={carouselTracks}
                  style={{ height: "100%" }}
                >
                  <ParticipantTile />
                </CarouselLayout>
                {focusTrack && <FocusLayout trackRef={focusTrack} />}
              </FocusLayoutContainer>
            )}

            {/* ✅ Participant names strip (below video) - COMMENTED OUT (info already on tiles) */}
            {/* <div className="flex gap-2 flex-wrap px-1">
              {participants.map((p) => (
                <div
                  key={p.identity}
                  className="flex items-center gap-1 text-xs text-muted-foreground bg-card rounded px-2 py-1 border border-border"
                >
                  <ParticipantName
                    participant={p}
                    className="font-medium text-foreground"
                  />
                  {/* ✅ TrackMutedIndicator per participant */}
            {/* <TrackMutedIndicator
                    trackRef={{
                      participant: p,
                      publication: p.getTrackPublication(
                        Track.Source.Microphone,
                      ),
                      source: Track.Source.Microphone,
                    }}
                    className="opacity-60"
                  /> */}
            {/* </div>
              ))}
            </div> */}
          </div>

          {/* ── Side panel ── */}
          {sidePanel !== null && (
            <aside
              className={`${sidePanel === "chat" ? "w-auto" : "w-96"} shrink-0 flex flex-col border-l border-border bg-card`}
              aria-label={sidePanel}
            >
              <div className="flex items-center justify-between px-4 py-2 border-b border-border shrink-0">
                <span className="text-sm font-medium capitalize">
                  {sidePanel}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  onClick={() => setSidePanel(null)}
                  aria-label="Close panel"
                >
                  <X size={16} />
                </Button>
              </div>

              <div
                ref={
                  sidePanel === "transcript" ? transcriptScrollRef : undefined
                }
                className="flex-1 overflow-hidden"
              >
                {sidePanel === "chat" && (
                  <div className="h-full overflow-y-auto">
                    <Chat className="h-full" />
                  </div>
                )}
                {sidePanel === "transcript" && (
                  <div className="h-full overflow-y-auto p-3 space-y-3">
                    {mergedTranscriptItems.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No transcript yet. Start speaking to see live text.
                      </p>
                    ) : (
                      mergedTranscriptItems.map((item) => (
                        <div
                          key={item.id}
                          className="border-l-2 border-border pl-3 py-1.5"
                        >
                          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            {item.speaker}
                          </span>
                          <p className="text-foreground text-sm mt-0.5 leading-relaxed">
                            {item.text}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
                {/* Whiteboard - COMMENTED OUT */}
                {/* {sidePanel === "whiteboard" && <Whiteboard />} */}
              </div>
            </aside>
          )}
        </main>

        {/* ── Bottom bar ── */}
        <div className="shrink-0 border-t border-border bg-card flex flex-col items-center gap-1 py-2 px-4">
          {/* ✅ VoiceAssistantControlBar — specialized bar for agent rooms.
               Shows agent state, has built-in leave button, mic toggle.
               Falls back to plain ControlBar when no agent present.        */}
          {hasAgent ? (
            <VoiceAssistantControlBar
              controls={{ microphone: true, leave: true }}
            />
          ) : (
            /* ✅ TrackToggle + MediaDeviceMenu + DisconnectButton as granular fallback */
            <div className="flex items-center gap-3">
              {/* Mic toggle with device picker */}
              <div className="flex items-center">
                <TrackToggle
                  source={Track.Source.Microphone}
                  className="rounded-r-none"
                />
                <MediaDeviceMenu
                  kind="audioinput"
                  className="rounded-l-none border-l-0"
                />
              </div>

              {/* Camera toggle with device picker */}
              <div className="flex items-center">
                <TrackToggle
                  source={Track.Source.Camera}
                  className="rounded-r-none"
                />
                <MediaDeviceMenu
                  kind="videoinput"
                  className="rounded-l-none border-l-0"
                />
              </div>

              {/* ✅ DisconnectButton — proper leave with aria label */}
              <DisconnectButton className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-md px-4 py-2 text-sm font-medium">
                Leave
              </DisconnectButton>
            </div>
          )}

          {/* Room code share with copy button */}
          {interviewToken && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Room code:</span>
              <code className="font-mono bg-muted px-2 py-1 rounded text-xs">
                {interviewToken}
              </code>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  navigator.clipboard.writeText(interviewToken);
                }}
                title="Copy room code"
                className="h-7 w-7 p-0"
                aria-label="Copy room code"
              >
                <Copy size={14} />
              </Button>
            </div>
          )}
        </div>
      </LayoutContextProvider>
    </div>
  );
};
