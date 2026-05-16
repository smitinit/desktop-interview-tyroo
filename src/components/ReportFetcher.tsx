import { useState } from "react";

type ReportData = {
  interview_token?: string;
  report?: {
    overall_score?: number;
    summary?: string;
    strengths?: string[];
    areas_for_improvement?: string[];
  };
};

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export function ReportFetcher() {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ReportData | null>(null);

  const fetchReport = async () => {
    setError(null);
    setReport(null);
    if (!token) {
      setError("Please enter a report token");
      return;
    }
    setLoading(true);
    try {
      const API_BASE =
        (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env
          ?.VITE_API_URL || "";
      const url = API_BASE
        ? `${API_BASE.replace(/\/$/, "")}/interview/${encodeURIComponent(token)}/report`
        : `/interview/${encodeURIComponent(token)}/report`;
      const resp = await fetch(url);
      if (!resp.ok) {
        const text = await resp.text();
        setError(`Fetch failed: ${resp.status} ${text}`);
        return;
      }
      const json = await resp.json();
      setReport(json);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Fetch Interview Report</CardTitle>
        <CardDescription>
          Paste an interview token to retrieve a saved report.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          <input
            aria-label="report-token"
            placeholder="Enter interview token"
            className="flex-1 rounded-md border px-2 py-1 text-sm"
            value={token}
            onChange={(e) => setToken(e.target.value.trim())}
          />
          <Button onClick={fetchReport} disabled={loading}>
            {loading ? "Fetching..." : "Fetch"}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              window.history.pushState({}, "", "/running-apps");
              window.dispatchEvent(new PopStateEvent("popstate"));
            }}
          >
            Running Apps
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setToken("");
              setReport(null);
              setError(null);
            }}
          >
            Clear
          </Button>
        </div>

        {error && <div className="mt-3 text-sm text-destructive">{error}</div>}

        {report && (
          <div className="mt-4 space-y-3">
            <div>
              <strong>Token:</strong> {report.interview_token}
            </div>
            <div>
              <strong>Overall score:</strong>{" "}
              {report.report?.overall_score ?? "—"}
            </div>
            <div>
              <strong>Summary:</strong>
              <div className="mt-1 whitespace-pre-wrap text-sm">
                {report.report?.summary ?? "—"}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong>Strengths</strong>
                <ul className="list-disc pl-5">
                  {(report.report?.strengths || []).map(
                    (s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ),
                  )}
                </ul>
              </div>
              <div>
                <strong>Areas for improvement</strong>
                <ul className="list-disc pl-5">
                  {(report.report?.areas_for_improvement || []).map(
                    (s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ),
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ReportFetcher;
