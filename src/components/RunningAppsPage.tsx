import { useCallback, useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AppInfo = {
  pid: string;
  name: string;
  memory: number;
};

type RunningAppsPageProps = {
  onBack: () => void;
};

type AppCategory =
  | "Browsers"
  | "Communication"
  | "Development"
  | "System"
  | "Other";

const CATEGORY_ORDER: AppCategory[] = [
  "Browsers",
  "Communication",
  "Development",
  "System",
  "Other",
];

function getAppCategory(name: string): AppCategory {
  const normalized = name.toLowerCase();

  if (/chrome|msedge|firefox|opera|brave|browser/.test(normalized)) {
    return "Browsers";
  }

  if (/discord|teams|slack|zoom|telegram|skype|whatsapp/.test(normalized)) {
    return "Communication";
  }

  if (
    /code|devenv|idea|studio|node|npm|yarn|bun|python|java|cargo/.test(
      normalized,
    )
  ) {
    return "Development";
  }

  if (
    /explorer|svchost|system|runtimebroker|dwm|taskhost|lsass|wininit|searchhost/.test(
      normalized,
    )
  ) {
    return "System";
  }

  return "Other";
}

export function RunningAppsPage({ onBack }: RunningAppsPageProps) {
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadApps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<AppInfo[]>("list_running_apps");
      setApps(result);
      console.log("RUNNING APPS:", result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadApps();
    }, 0);
    return () => clearTimeout(t);
  }, [loadApps]);

  const categorizedApps = useMemo(() => {
    const grouped = new Map<AppCategory, AppInfo[]>();
    for (const category of CATEGORY_ORDER) {
      grouped.set(category, []);
    }

    for (const app of apps) {
      const category = getAppCategory(app.name);
      grouped.get(category)?.push(app);
    }

    for (const [category, groupApps] of grouped) {
      grouped.set(
        category,
        [...groupApps].sort(
          (a, b) => b.memory - a.memory || a.name.localeCompare(b.name),
        ),
      );
    }

    return grouped;
  }, [apps]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <Card>
        <CardHeader className="space-y-2">
          <CardTitle className="text-2xl">Task 4: Running Processes</CardTitle>
          <CardDescription>
            Live list from the Rust backend using sysinfo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={loadApps} disabled={loading}>
              {loading ? "Refreshing..." : "Refresh"}
            </Button>
            <Button variant="outline" onClick={onBack}>
              Back
            </Button>
          </div>

          {error && <div className="text-sm text-destructive">{error}</div>}

          {!error && apps.length === 0 && !loading && (
            <div className="text-sm text-muted-foreground">
              No processes returned.
            </div>
          )}

          {apps.length > 0 && (
            <div className="space-y-4">
              {CATEGORY_ORDER.map((category) => {
                const categoryApps = categorizedApps.get(category) ?? [];
                if (categoryApps.length === 0) {
                  return null;
                }

                return (
                  <div
                    key={category}
                    className="overflow-x-auto rounded-md border"
                  >
                    <div className="border-b bg-muted/30 px-3 py-2 text-sm font-semibold">
                      {category} ({categoryApps.length})
                    </div>
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40 text-left">
                        <tr>
                          <th className="px-3 py-2 font-medium">PID</th>
                          <th className="px-3 py-2 font-medium">Name</th>
                          <th className="px-3 py-2 font-medium">Memory (KB)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categoryApps.map((app) => (
                          <tr
                            key={`${app.pid}-${app.name}`}
                            className="border-t"
                          >
                            <td className="px-3 py-2">{app.pid}</td>
                            <td className="px-3 py-2">{app.name}</td>
                            <td className="px-3 py-2">
                              {app.memory.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default RunningAppsPage;
