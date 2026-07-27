"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ApiKey = {
  createdAt: string;
  id: string;
  label: string;
  lastUsedAt: string | null;
  provider: "OPENAI" | "ANTHROPIC" | "GOOGLE";
  status: "ACTIVE" | "INVALID" | "REVOKED";
};

type ApiKeyListResponse = { keys: ApiKey[] };

export function ApiKeySettings() {
  const [label, setLabel] = useState("");
  const [key, setKey] = useState("");
  const [provider, setProvider] = useState<ApiKey["provider"]>("OPENAI");
  const queryClient = useQueryClient();
  const keysQuery = useQuery({
    queryKey: ["api-keys"],
    queryFn: async (): Promise<ApiKeyListResponse> => {
      const response = await fetch("/api/v1/api-keys");
      if (!response.ok) throw new Error("Unable to load API keys.");
      return response.json() as Promise<ApiKeyListResponse>;
    },
  });
  const createKey = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/v1/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, label, key }),
      });
      if (!response.ok) throw new Error("Unable to save the API key.");
    },
    onSuccess: async () => {
      setKey("");
      setLabel("");
      await queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
  });
  const revokeKey = useMutation({
    mutationFn: async (keyId: string) => {
      const response = await fetch(`/api/v1/api-keys/${keyId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Unable to remove the API key.");
    },
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ["api-keys"] }),
  });
  const error = keysQuery.error ?? createKey.error ?? revokeKey.error;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><KeyRound className="size-4" /> Provider API keys</CardTitle>
        <p className="text-sm text-muted-foreground">Keys are encrypted server-side and are never returned after saving.</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <form className="grid gap-3 md:grid-cols-[9rem_1fr_1fr_auto]" onSubmit={(event) => { event.preventDefault(); createKey.mutate(); }}>
          <select aria-label="Provider" className="rounded-md border bg-background px-3 text-sm" onChange={(event) => setProvider(event.target.value as ApiKey["provider"])} value={provider}>
            <option value="OPENAI">OpenAI</option><option value="ANTHROPIC">Anthropic</option><option value="GOOGLE">Google</option>
          </select>
          <input className="h-9 rounded-md border bg-background px-3 text-sm" minLength={1} onChange={(event) => setLabel(event.target.value)} placeholder="Key label" required value={label} />
          <input className="h-9 rounded-md border bg-background px-3 text-sm" minLength={16} onChange={(event) => setKey(event.target.value)} placeholder="Paste provider key" required type="password" value={key} />
          <Button disabled={createKey.isPending} type="submit">Save key</Button>
        </form>
        {error ? <p className="text-sm text-red-400">{error.message}</p> : null}
        <div className="divide-y rounded-md border">
          {keysQuery.data?.keys.map((item) => <div className="flex items-center justify-between gap-4 p-3 text-sm" key={item.id}><div><p className="font-medium">{item.label}</p><p className="text-xs text-muted-foreground">{item.provider} · {item.status}</p></div><Button aria-label={`Remove ${item.label}`} disabled={revokeKey.isPending || item.status === "REVOKED"} onClick={() => revokeKey.mutate(item.id)} size="icon" variant="ghost"><Trash2 className="size-4" /></Button></div>)}
          {keysQuery.data?.keys.length === 0 ? <p className="p-4 text-sm text-muted-foreground">No API keys saved.</p> : null}
        </div>
      </CardContent>
    </Card>
  );
}
