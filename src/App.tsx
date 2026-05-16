/**
 * App.tsx
 *
 * Entry point. Manages the three app states:
 *   "prejoin"   — PreJoin screen (outside RoomContext — required by LiveKit)
 *   "loading"   — connecting to LiveKit server
 *   "connected" — InterviewRoom is live
 *
 * Key correctness notes:
 * - `Room` instance is created once, outside the component, so it never
 *   re-instantiates on re-render.
 * - `PreJoin` must NOT be nested inside `RoomContext.Provider` — it manages
 *   its own local media tracks independently.
 * - `onDisconnect` calls `room.disconnect()` which fires the "disconnected"
 *   event, which in turn resets state back to "prejoin".
 */

import { useCallback, useEffect, useState } from "react";
import { RoomContext } from "@livekit/components-react";
import { Room } from "livekit-client";
import "@livekit/components-styles";

import { InterviewRoom } from "./components/InterviewRoom";
import { Step1InterviewType } from "./components/Step1InterviewType";
import { Step2InterviewDetails } from "./components/Step2InterviewDetails";
import { Step3DevicesAndJoin } from "./components/Step3DevicesAndJoin";
import { Stepper } from "./components/Stepper";
import { RunningAppsPage } from "./components/RunningAppsPage";
import type { TokenResponse } from "./types";
import { useWizardStore } from "./store/wizardStore";
import useRoleFormStore from "./store/roleFormStore";
import useJdResumeFormStore from "./store/jdResumeFormStore";

// ─── Env ──────────────────────────────────────────────────────────────────────

const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const LIVEKIT_URL: string = import.meta.env.VITE_LIVEKIT_URL ?? "";
if (!LIVEKIT_URL) {
  throw new Error(
    "VITE_LIVEKIT_URL is not set. Add it to your .env file before running.",
  );
}

function getInterviewTokenFromPath(): string | null {
  const match = window.location.pathname.match(
    /^\/interview\/([a-zA-Z0-9_-]+)$/,
  );
  return match?.[1] ?? null;
}

// ─── Stable user ID ───────────────────────────────────────────────────────────
// Persisted to sessionStorage so refreshing mid-interview keeps the same
// identity and does not create a duplicate participant row in the DB.
function getOrCreateUserId(): string {
  const KEY = "interview_user_id";
  const existing = sessionStorage.getItem(KEY);
  if (existing) return existing;
  const id = `user-${crypto.randomUUID()}`;
  sessionStorage.setItem(KEY, id);
  return id;
}
const dummyUserId = getOrCreateUserId();

// ─── Stable room instance ─────────────────────────────────────────────────────
// Created once outside the component so it never re-instantiates on re-render.
const room = new Room();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    void room.disconnect();
  });
}
// ─── Types ────────────────────────────────────────────────────────────────────

type AppState = "prejoin" | "loading" | "connected";

// ─── Component ────────────────────────────────────────────────────────────────

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname,
  );
  const [appState, setAppState] = useState<AppState>("prejoin");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [interviewToken, setInterviewToken] = useState<string | null>(() =>
    getInterviewTokenFromPath(),
  );
  const [participantIdentity, setParticipantIdentity] = useState<string>("");

  // When the room fires "disconnected", return to the pre-join screen.
  useEffect(() => {
    const handleDisconnected = () => {
      setAppState("prejoin");
      setErrorMsg("");
    };

    room.on("disconnected", handleDisconnected);

    return () => {
      room.off("disconnected", handleDisconnected);
      void room.disconnect();
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname);
      const token = getInterviewTokenFromPath();
      setInterviewToken(token);
      useWizardStore.setState((state) => ({
        data: {
          ...state.data,
          roomMode: token ? "join" : "new",
          roomCode: token ?? "",
        },
      }));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // initial currentPath and wizard state are set during initialization

  const handleJoin = useCallback(
    async (values: {
      username: string;
      roomMode: "new" | "join";
      roomCode?: string;
      audioDeviceId?: string;
      videoDeviceId?: string;
    }) => {
      setAppState("loading");
      setErrorMsg("");

      const wizardData = useWizardStore.getState().data;
      useWizardStore.getState().setData(values);
      const mergedData = useWizardStore.getState().data;
      // gather per-form stores so we can send the full context
      const roleForm = useRoleFormStore.getState().values;
      const jdForm = useJdResumeFormStore.getState().values;

      const resolvedUsername = values.username.trim() || "candidate";
      setUsername(resolvedUsername);

      try {
        const codeFromForm = (mergedData.roomCode ?? "").trim();
        const activeToken =
          mergedData.roomMode === "join"
            ? codeFromForm || interviewToken || getInterviewTokenFromPath()
            : null;

        if (mergedData.roomMode === "join" && !activeToken) {
          throw new Error("Enter an interview code to join an existing room.");
        }

        let joinRes: Response;
        if (activeToken) {
          joinRes = await fetch(
            `${API_URL}/interview/${encodeURIComponent(activeToken)}/join?username=${encodeURIComponent(resolvedUsername)}&user_id=${encodeURIComponent(dummyUserId)}`,
          );
        } else {
          const context = {
            // core wizard fields
            candidate_name: wizardData.candidateName || resolvedUsername,
            interview_type: wizardData.interviewType,
            job_description: wizardData.jobDescription,
            resume_text: wizardData.resumeText,
            company_name: wizardData.companyName,
            role_title: wizardData.roleTitle,
            target_role: wizardData.targetRole,
            experience_level: wizardData.experienceLevel,
            custom_notes: wizardData.customNotes,
            // role form fields (if present)
            role_email: roleForm.email_address,
            role_phone: roleForm.phone_number,
            preferred_language: roleForm.preferred_language,
            job_role_position: roleForm.job_role_position,
            domain_industry: roleForm.domain_industry,
            years_of_experience: roleForm.years_of_experience,
            target_company: roleForm.target_company,
            interview_type_choice: roleForm.interview_type,
            difficulty_level: roleForm.difficulty_level,
            focus_areas: roleForm.focus_areas,
            job_description_text: roleForm.job_description_text,
            // jd/resume form fields
            paste_job_description: jdForm.pasteJobDescription,
            jd_role_title: jdForm.job_role_title,
            jd_company_name: jdForm.company_name,
            jd_experience_level: jdForm.experience_level,
            jd_focus_areas: jdForm.focus_areas,
            interview_style: jdForm.interview_style,
            jd_resume_text: jdForm.resume_text,
            jd_uploaded_text: jdForm.jd_uploaded_text,
          };
          joinRes = await fetch(`${API_URL}/interview/new`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: resolvedUsername,
              user_id: dummyUserId,
              context,
            }),
          });
        }
        if (!joinRes.ok) {
          throw new Error(
            `Server error: ${joinRes.status} ${joinRes.statusText}`,
          );
        }
        const data = (await joinRes.json()) as TokenResponse;
        setParticipantIdentity(data.identity ?? "");

        if (data.interview_token) {
          const nextPath = `/interview/${data.interview_token}`;
          if (window.location.pathname !== nextPath) {
            window.history.replaceState({}, "", nextPath);
          }
          setInterviewToken(data.interview_token);
          useWizardStore.getState().setData({
            roomMode: "join",
            roomCode: data.interview_token,
          });
        }

        await room.connect(LIVEKIT_URL, data.token);
        if (values.audioDeviceId) {
          try {
            await room.switchActiveDevice("audioinput", values.audioDeviceId);
          } catch (err) {
            console.warn("Failed to switch audio input device:", err);
          }
        }
        if (values.videoDeviceId) {
          try {
            await room.switchActiveDevice("videoinput", values.videoDeviceId);
          } catch (err) {
            console.warn("Failed to switch video input device:", err);
          }
        }
        setAppState("connected");
        if (data.interview_token && data.identity) {
          void fetch(
            `${API_URL}/interview/${encodeURIComponent(data.interview_token)}/events`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                event_type: "participant_joined",
                username: resolvedUsername,
                identity: data.identity,
                payload: { room: data.room },
              }),
            },
          ).catch(() => undefined);
        }
        // Do not block room UI on mic enabling; mimic Meet-style quick room entry.
        void room.localParticipant
          .setMicrophoneEnabled(true)
          .catch((err) => console.error("Failed to enable mic on join:", err));
        void (async () => {
          const devices = await navigator.mediaDevices
            .enumerateDevices()
            .catch(() => []);
          const hasCamera = devices.some((d) => d.kind === "videoinput");
          if (hasCamera) {
            await room.localParticipant
              .setCameraEnabled(true)
              .catch((err) =>
                console.warn("Failed to enable camera on join:", err),
              );
          }
        })();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setErrorMsg(message);
        setAppState("prejoin");
      }
    },
    [interviewToken],
  );

  const handleDisconnect = useCallback(() => {
    if (interviewToken && participantIdentity) {
      void fetch(
        `${API_URL}/interview/${encodeURIComponent(interviewToken)}/events`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event_type: "participant_left",
            username: username || "candidate",
            identity: participantIdentity,
            payload: {},
          }),
        },
      ).catch(() => undefined);
    }
    void room.disconnect();
    // State will be reset by the "disconnected" event listener above
  }, [interviewToken, participantIdentity, username]);

  if (currentPath === "/running-apps") {
    return (
      <RunningAppsPage
        onBack={() => {
          window.history.pushState({}, "", "/");
          window.dispatchEvent(new PopStateEvent("popstate"));
        }}
      />
    );
  }

  // PreJoin is intentionally rendered OUTSIDE RoomContext.Provider.
  // It manages local media tracks on its own and does not need a room.
  if (appState !== "connected") {
    return (
      <Stepper stepLabels={["Interview type", "Details", "Join"]}>
        <Step1InterviewType />
        <Step2InterviewDetails />
        <Step3DevicesAndJoin
          isLoading={appState === "loading"}
          errorMsg={errorMsg}
          onJoin={handleJoin}
        />
      </Stepper>
    );
  }

  return (
    <RoomContext.Provider value={room}>
      <InterviewRoom
        username={username}
        interviewToken={interviewToken ?? ""}
        participantIdentity={participantIdentity}
        onDisconnect={handleDisconnect}
      />
    </RoomContext.Provider>
  );
}
