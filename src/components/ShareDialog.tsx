"use client";

import { FormEvent, useEffect, useState } from "react";
import type { ShareRecord, ShareRole, User } from "@/lib/types";

export function ShareDialog({
  documentId,
  ownerName,
  canManage,
  onClose,
}: {
  documentId: string;
  ownerName: string;
  canManage: boolean;
  onClose: () => void;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [shares, setShares] = useState<ShareRecord[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function load() {
    const [usersResponse, sharesResponse] = await Promise.all([
      fetch("/api/users"),
      fetch(`/api/documents/${documentId}/share`),
    ]);
    const usersData = await usersResponse.json();
    const sharesData = await sharesResponse.json();
    if (!sharesResponse.ok) {
      setError(sharesData.error || "Could not load sharing.");
      return;
    }
    setUsers(usersData.users || []);
    setShares(sharesData.shares || []);
    if (!email && usersData.users?.[0]) {
      setEmail(usersData.users[0].email);
    }
  }

  useEffect(() => {
    void load();
  }, [documentId]);

  async function onShare(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch(`/api/documents/${documentId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not share this document.");
      return;
    }
    await load();
  }

  async function onRevoke(userId: string) {
    setPending(true);
    setError("");
    const response = await fetch(`/api/documents/${documentId}/share`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not remove access.");
      return;
    }
    await load();
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[rgba(29,25,20,0.35)] p-4">
      <div className="folio-card w-full max-w-lg p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Share document</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Owner: {ownerName}</p>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-[var(--muted)]">
            Close
          </button>
        </div>

        {canManage ? (
          <form onSubmit={onShare} className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <select
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="rounded-xl border border-[var(--line)] bg-white px-3 py-2"
            >
              {users.map((user) => (
                <option key={user.id} value={user.email}>
                  {user.name} · {user.email}
                </option>
              ))}
            </select>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as ShareRole)}
              className="rounded-xl border border-[var(--line)] bg-white px-3 py-2"
            >
              <option value="editor">Can edit</option>
              <option value="viewer">Can view</option>
            </select>
            <button
              type="submit"
              disabled={pending || !email}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              Share
            </button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-[var(--muted)]">
            Only the owner can change who has access.
          </p>
        )}

        {error ? <p className="mt-3 text-sm text-[var(--danger)]">{error}</p> : null}

        <ul className="mt-5 divide-y divide-[var(--line)]">
          {shares.length === 0 ? (
            <li className="py-3 text-sm text-[var(--muted)]">Not shared with anyone yet.</li>
          ) : (
            shares.map((share) => (
              <li key={share.userId} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{share.name}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {share.email} · {share.role === "editor" ? "Can edit" : "Can view"}
                  </p>
                </div>
                {canManage ? (
                  <button
                    type="button"
                    onClick={() => onRevoke(share.userId)}
                    className="text-sm text-[var(--danger)]"
                  >
                    Remove
                  </button>
                ) : null}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
