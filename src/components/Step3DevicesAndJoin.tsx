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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWizardStore } from "@/store/wizardStore";

interface Step3DevicesAndJoinProps {
  isLoading: boolean;
  errorMsg: string;
  onJoin: (values: {
    username: string;
    roomMode: "new" | "join";
    roomCode?: string;
    audioDeviceId?: string;
    videoDeviceId?: string;
  }) => void;
}

export function Step3DevicesAndJoin({
  isLoading,
  errorMsg,
  onJoin,
}: Step3DevicesAndJoinProps) {
  const { data, setData, prevStep } = useWizardStore();
  const [username, setUsername] = useState(
    () => data.username || data.candidateName || "",
  );
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<string>(
    data.audioDeviceId,
  );
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState<string>(
    data.videoDeviceId,
  );
  const [usernameError, setUsernameError] = useState<string>("");
  const [roomCodeError, setRoomCodeError] = useState<string>("");

  const audioDevices = useMediaDevices({ kind: "audioinput" });
  const videoDevices = useMediaDevices({ kind: "videoinput" });

  // If the user hasn't typed a username yet, show the candidateName as a fallback in the input.
  // Avoid calling setState synchronously inside effects to satisfy lint rules.

  const audioDeviceId = useMemo(
    () => selectedAudioDeviceId || audioDevices[0]?.deviceId || "default",
    [selectedAudioDeviceId, audioDevices],
  );
  const videoDeviceId = useMemo(
    () => selectedVideoDeviceId || videoDevices[0]?.deviceId || "default",
    [selectedVideoDeviceId, videoDevices],
  );

  const handleSubmit = () => {
    const normalizedUsername = username.trim();

    if (!normalizedUsername) {
      setUsernameError("Candidate name is required");
      return;
    }

    if (data.roomMode === "join" && !(data.roomCode ?? "").trim()) {
      setRoomCodeError("Interview code is required to join");
      return;
    }

    setUsernameError("");
    setRoomCodeError("");
    setData({
      username: normalizedUsername,
      candidateName: normalizedUsername,
      audioDeviceId,
      videoDeviceId,
    });
    onJoin({
      username: normalizedUsername,
      roomMode: data.roomMode,
      roomCode: (data.roomCode ?? "").trim() || undefined,
      audioDeviceId,
      videoDeviceId,
    });
  };

  return (
    <div className="space-y-5 pt-4">
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Join the room
        </h1>
        <p className="text-sm text-muted-foreground">
          Confirm your identity, choose devices, and start the interview.
        </p>
      </div>

      {errorMsg && (
        <div
          className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {errorMsg}
        </div>
      )}

      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Room mode</CardTitle>
          <CardDescription>
            Start a new interview room or rejoin an existing one.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant={data.roomMode === "new" ? "default" : "outline"}
            onClick={() => setData({ roomMode: "new" })}
          >
            Start new room
          </Button>
          <Button
            type="button"
            variant={data.roomMode === "join" ? "default" : "outline"}
            onClick={() => setData({ roomMode: "join" })}
          >
            Join with code
          </Button>
        </CardContent>
      </Card>

      {data.roomMode === "join" && (
        <div className="space-y-2">
          <Label htmlFor="roomCode">Interview code</Label>
          <Input
            id="roomCode"
            aria-invalid={Boolean(roomCodeError)}
            value={data.roomCode}
            onChange={(event) => {
              setRoomCodeError("");
              setData({ roomCode: event.target.value });
            }}
            placeholder="e.g. ab12cd34ef"
          />
          {roomCodeError && (
            <p className="text-sm text-destructive">{roomCodeError}</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="username">Candidate name</Label>
        <Input
          id="username"
          value={username}
          aria-invalid={Boolean(usernameError)}
          onChange={(event) => {
            setUsernameError("");
            setUsername(event.target.value);
          }}
          placeholder="Enter candidate name"
        />
        {usernameError && (
          <p className="text-sm text-destructive">{usernameError}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="audioDevice">Microphone</Label>
          <Select
            value={audioDeviceId}
            onValueChange={setSelectedAudioDeviceId}
          >
            <SelectTrigger id="audioDevice" className="w-full">
              <SelectValue placeholder="Select microphone" />
            </SelectTrigger>
            <SelectContent>
              {audioDevices.length === 0 ? (
                <SelectItem value="default">Default microphone</SelectItem>
              ) : (
                audioDevices.map((device) => (
                  <SelectItem key={device.deviceId} value={device.deviceId}>
                    {device.label || "Microphone"}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="videoDevice">Camera</Label>
          <Select
            value={videoDeviceId}
            onValueChange={setSelectedVideoDeviceId}
          >
            <SelectTrigger id="videoDevice" className="w-full">
              <SelectValue placeholder="Select camera" />
            </SelectTrigger>
            <SelectContent>
              {videoDevices.length === 0 ? (
                <SelectItem value="default">Default camera</SelectItem>
              ) : (
                videoDevices.map((device) => (
                  <SelectItem key={device.deviceId} value={device.deviceId}>
                    {device.label || "Camera"}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={prevStep}
          disabled={isLoading}
        >
          Back
        </Button>
        <Button
          type="button"
          className="flex-1"
          onClick={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? "Joining..." : "Join room"}
        </Button>
      </div>
    </div>
  );
}
