import { useMemo, useState } from "react";
import { useMediaDevices } from "@livekit/components-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DropdownMenuContent } from "@/components/ui/dropdown-menu";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PreJoinScreenProps {
  isLoading: boolean;
  errorMsg: string;
  roomCode: string;
  roomMode: "new" | "join";
  onRoomCodeChange: (value: string) => void;
  onRoomModeChange: (mode: "new" | "join") => void;
  onJoin: (values: {
    username: string;
    roomMode: "new" | "join";
    roomCode?: string;
    audioDeviceId?: string;
    videoDeviceId?: string;
  }) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function generateDefaultUsername(): string {
  const adjectives = [
    "Quick",
    "Bright",
    "Clever",
    "Eager",
    "Friendly",
    "Happy",
    "Keen",
    "Lively",
    "Merry",
    "Nice",
  ];
  const animals = [
    "Panda",
    "Tiger",
    "Eagle",
    "Dolphin",
    "Penguin",
    "Hawk",
    "Otter",
    "Whale",
    "Llama",
    "Fox",
  ];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  const num = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  return `${adj}${animal}${num}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function PreJoinScreen({
  isLoading,
  errorMsg,
  roomCode,
  roomMode,
  onRoomCodeChange,
  onRoomModeChange,
  onJoin,
}: PreJoinScreenProps) {
  const [username, setUsername] = useState<string>(() =>
    generateDefaultUsername(),
  );
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<
    string | null
  >(null);
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState<
    string | null
  >(null);

  const audioDevices = useMediaDevices({ kind: "audioinput" });
  const videoDevices = useMediaDevices({ kind: "videoinput" });
  const audioDeviceId = useMemo(() => {
    if (selectedAudioDeviceId) {
      return selectedAudioDeviceId;
    }
    return audioDevices[0]?.deviceId ?? "default";
  }, [selectedAudioDeviceId, audioDevices]);
  const videoDeviceId = useMemo(() => {
    if (selectedVideoDeviceId) {
      return selectedVideoDeviceId;
    }
    return videoDevices[0]?.deviceId ?? "default";
  }, [selectedVideoDeviceId, videoDevices]);

  const handleSubmit = () => {
    onJoin({
      username: username.trim() || "candidate",
      roomMode,
      roomCode: (roomCode ?? "").trim() || undefined,
      audioDeviceId,
      videoDeviceId,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background p-5">
        <div
          className="flex items-center justify-center gap-3 p-6 text-muted-foreground text-sm"
          role="status"
          aria-live="polite"
        >
          <div
            className="w-5 h-5 border-2 border-muted-foreground border-t-primary rounded-full animate-spin"
            aria-hidden="true"
          />
          <span>Joining room...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-5">
      <Card className="w-full max-w-[440px]">
        <CardHeader className="space-y-3">
          <div className="flex items-center gap-3">
            <div>
              <CardTitle>AI Technical Interview</CardTitle>
              <CardDescription>Check your audio before joining</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {errorMsg && (
            <div
              className="flex items-center gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
              role="alert"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={roomMode === "new" ? "default" : "outline"}
              onClick={() => onRoomModeChange("new")}
            >
              Start new room
            </Button>
            <Button
              type="button"
              variant={roomMode === "join" ? "default" : "outline"}
              onClick={() => onRoomModeChange("join")}
            >
              Join with code
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pj-room-code">Interview code</Label>
            <Input
              id="pj-room-code"
              type="text"
              placeholder="e.g. ab12cd34ef"
              value={roomCode}
              onChange={(e) => onRoomCodeChange(e.target.value)}
              disabled={roomMode === "new"}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pj-username">Username</Label>
            <Input
              id="pj-username"
              type="text"
              placeholder="Your name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pj-audio-device">Microphone</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full justify-between truncate"
                    aria-label="Select microphone input"
                  >
                    {audioDevices.find((d) => d.deviceId === audioDeviceId)
                      ?.label || "Select microphone"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="max-h-60 overflow-y-auto w-full"
                >
                  {audioDevices.length === 0 ? (
                    <DropdownMenuItem disabled>
                      No microphones detected
                    </DropdownMenuItem>
                  ) : (
                    audioDevices.map((device) => (
                      <DropdownMenuItem
                        key={device.deviceId}
                        onClick={() =>
                          setSelectedAudioDeviceId(device.deviceId)
                        }
                      >
                        {device.label || "Microphone"}
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pj-video-device">Camera</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full justify-between truncate"
                    aria-label="Select camera input"
                  >
                    {videoDevices.find((d) => d.deviceId === videoDeviceId)
                      ?.label || "Select camera"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="max-h-60 overflow-y-auto w-full"
                >
                  {videoDevices.length === 0 ? (
                    <DropdownMenuItem disabled>
                      No cameras detected
                    </DropdownMenuItem>
                  ) : (
                    videoDevices.map((device) => (
                      <DropdownMenuItem
                        key={device.deviceId}
                        onClick={() =>
                          setSelectedVideoDeviceId(device.deviceId)
                        }
                      >
                        {device.label || "Camera"}
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* <div className="space-y-2">
            <div className="overflow-hidden rounded-lg border border-border bg-muted aspect-video flex items-center justify-center">
              {videoTrack ? (
                <video
                  ref={previewRef}
                  className="h-full w-full object-cover"
                  autoPlay
                  muted
                  playsInline
                />
              ) : (
                <div className="text-sm text-muted-foreground">
                  Camera preview
                </div>
              )}
            </div>
          </div> */}

          <Button type="button" className="w-full" onClick={handleSubmit}>
            Join Room
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
