"use client";

// Team management, stored on the server. The API checks on every request that the
// signed-in account manages the team (players linked to a team can read it and update
// their own sizes only), so this page shows exactly what the server allows.

import { useCallback, useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { Users, Plus, Upload, Link as LinkIcon, ShoppingBag, ChevronRight, Shield, Layers, Lock, Download, Copy } from "lucide-react";
import { Button, Input, Select, Badge, Card, Alert, EmptyState } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  fetchTeams,
  createTeam as apiCreateTeam,
  fetchTeamMembers,
  addTeamMember,
  updateTeamMember,
  removeTeamMember,
  createSizeLink,
  type ApiTeam,
  type ApiTeamMember,
  type TeamMemberInput,
} from "@/lib/api-client";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const TEAM_SPORTS = ["Cricket", "Football", "Basketball", "Volleyball", "Kabaddi", "Badminton", "Kho Kho", "Other"];
const EMPTY_PLAYER = { name: "", email: "", phone: "", jerseyNumber: "", shirtSize: "M", chestSize: "", waistSize: "" };

type Notice = { type: "success" | "error" | "info"; text: string } | null;

export function ForTeamsPage() {
  const { token, user, isLoading: authLoading } = useAuth();
  const [teams, setTeams] = useState<ApiTeam[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [teamSport, setTeamSport] = useState("Cricket");
  const [teamType, setTeamType] = useState("SCHOOL");
  const [creating, setCreating] = useState(false);

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [players, setPlayers] = useState<ApiTeamMember[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [newPlayer, setNewPlayer] = useState(EMPTY_PLAYER);
  const [savingPlayer, setSavingPlayer] = useState(false);
  const [importCsv, setImportCsv] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [sizeLink, setSizeLink] = useState<{ url: string; expiresAt: string } | null>(null);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId);
  const isManager = selectedTeam?.access === "MANAGER";
  const fail = (err: unknown, fallback: string) =>
    setNotice({ type: "error", text: err instanceof Error ? err.message : fallback });

  const loadTeams = useCallback(async () => {
    if (!token) return;
    setLoadingTeams(true);
    try {
      setTeams(await fetchTeams(token));
    } catch (err) {
      fail(err, "Could not load your teams.");
    } finally {
      setLoadingTeams(false);
    }
  }, [token]);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  useEffect(() => {
    setSizeLink(null);
    if (!token || !selectedTeamId) {
      setPlayers([]);
      return;
    }
    setLoadingPlayers(true);
    fetchTeamMembers(token, selectedTeamId)
      .then(setPlayers)
      .catch((err) => fail(err, "Could not load the roster."))
      .finally(() => setLoadingPlayers(false));
  }, [token, selectedTeamId]);

  const refreshCounts = (list: ApiTeamMember[]) =>
    setTeams((prev) =>
      prev.map((t) =>
        t.id === selectedTeamId ? { ...t, memberCount: list.length, sizesCollected: list.filter((p) => p.shirtSize).length } : t,
      ),
    );

  const createTeam = async () => {
    if (!token || !teamName.trim()) return;
    setCreating(true);
    setNotice(null);
    try {
      const team = await apiCreateTeam(token, { name: teamName.trim(), sport: teamSport, type: teamType });
      setTeams((prev) => [{ ...team, memberCount: 0, sizesCollected: 0, access: "MANAGER" }, ...prev]);
      setSelectedTeamId(team.id);
      setShowCreate(false);
      setTeamName("");
      setNotice({ type: "success", text: `${team.name} created.` });
    } catch (err) {
      fail(err, "Could not create the team.");
    } finally {
      setCreating(false);
    }
  };

  const addPlayer = async () => {
    if (!token || !selectedTeamId || !newPlayer.name.trim()) return;
    setSavingPlayer(true);
    setNotice(null);
    try {
      const body: TeamMemberInput = Object.fromEntries(
        Object.entries(newPlayer).filter(([, v]) => v.trim() !== ""),
      ) as TeamMemberInput;
      const created = await addTeamMember(token, selectedTeamId, body);
      const next = [...players, created];
      setPlayers(next);
      refreshCounts(next);
      setNewPlayer(EMPTY_PLAYER);
      setShowAddPlayer(false);
    } catch (err) {
      fail(err, "Could not add the player.");
    } finally {
      setSavingPlayer(false);
    }
  };

  const savePlayer = async (player: ApiTeamMember, patch: TeamMemberInput) => {
    if (!token || !selectedTeamId) return;
    const before = players;
    const next = players.map((p) => (p.id === player.id ? { ...p, ...patch } : p));
    setPlayers(next);
    try {
      const saved = await updateTeamMember(token, selectedTeamId, player.id, patch);
      const merged = next.map((p) => (p.id === player.id ? saved : p));
      setPlayers(merged);
      refreshCounts(merged);
    } catch (err) {
      setPlayers(before);
      fail(err, "Could not save the change.");
    }
  };

  const removePlayer = async (player: ApiTeamMember) => {
    if (!token || !selectedTeamId) return;
    if (!window.confirm(`Remove ${player.name} from the team?`)) return;
    try {
      await removeTeamMember(token, selectedTeamId, player.id);
      const next = players.filter((p) => p.id !== player.id);
      setPlayers(next);
      refreshCounts(next);
    } catch (err) {
      fail(err, "Could not remove the player.");
    }
  };

  const parsedCsv = useMemo(() => {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
    return lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim());
      const row: Record<string, string> = {};
      header.forEach((h, i) => (row[h] = values[i] ?? ""));
      return {
        name: row.name || row.player || "",
        jerseyNumber: row["jersey number"] || row.jersey || row.number || "",
        shirtSize: (row["shirt size"] || row.shirt || row.size || "").toUpperCase(),
        chestSize: row.chest || "",
        waistSize: row.waist || "",
        email: row.email || "",
        phone: row.phone || "",
      };
    }).filter((r) => r.name);
  }, [csvText]);

  const handleImportCsv = async () => {
    if (!token || !selectedTeamId || !parsedCsv.length) return;
    setImporting(true);
    setNotice(null);
    const added: ApiTeamMember[] = [];
    const problems: string[] = [];
    // One request per row so a bad row (duplicate number, bad size) does not lose the rest.
    for (const row of parsedCsv) {
      try {
        const body = Object.fromEntries(Object.entries(row).filter(([, v]) => v !== "")) as TeamMemberInput;
        added.push(await addTeamMember(token, selectedTeamId, body));
      } catch (err) {
        problems.push(`${row.name}: ${err instanceof Error ? err.message : "failed"}`);
      }
    }
    const next = [...players, ...added];
    setPlayers(next);
    refreshCounts(next);
    setImporting(false);
    if (!problems.length) {
      setImportCsv(false);
      setCsvText("");
    }
    setNotice({
      type: problems.length ? "error" : "success",
      text: `${added.length} player${added.length === 1 ? "" : "s"} imported.${problems.length ? ` Not imported — ${problems.join("; ")}` : ""}`,
    });
  };

  const shareCollectionLink = async () => {
    if (!token || !selectedTeamId) return;
    setNotice(null);
    try {
      const link = await createSizeLink(token, selectedTeamId);
      const url = `${window.location.origin}${link.link}`;
      setSizeLink({ url, expiresAt: link.expiresAt });
      await navigator.clipboard?.writeText(url).catch(() => undefined);
    } catch (err) {
      fail(err, "Could not create a size link.");
    }
  };

  const exportCsv = () => {
    if (!selectedTeam) return;
    const esc = (v?: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
    const rows = players.map((p) => [p.name, p.jerseyNumber, p.shirtSize, p.chestSize, p.waistSize, p.email, p.phone].map(esc).join(","));
    const csv = ["name,jersey number,shirt size,chest,waist,email,phone", ...rows].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedTeam.slug || "team"}-roster.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sizeCollectedCount = players.filter((p) => p.shirtSize).length;

  if (!authLoading && !user) {
    return (
      <main className="pt-20 pb-16 bg-white min-h-screen">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mt-6">
            <Badge variant="lime">For Teams</Badge>
            <h1 className="mt-3 text-3xl font-bold text-navy">Kit out your whole team</h1>
            <p className="mt-2 text-steel">
              Create a team, add players or send them a link to enter their own number and size, then order
              matching custom kits in one go. Your roster is saved to your account and only you can manage it.
            </p>
          </div>
          <Card className="mt-8 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy/5 text-navy">
              <Lock size={22} />
            </div>
            <h2 className="mt-3 text-lg font-semibold text-navy">Sign in to manage teams</h2>
            <p className="mt-1 text-sm text-steel">Teams and player sizes are stored securely against your account.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button asChild variant="primary"><NextLink href="/account">Sign in or register</NextLink></Button>
              <Button asChild variant="secondary"><NextLink href="/for-organisations">Ordering for an organisation?</NextLink></Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-20 pb-16 bg-white min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="lime">For Teams</Badge>
            <h1 className="mt-3 text-3xl font-bold text-navy">Manage your teams</h1>
            <p className="mt-2 text-steel max-w-xl">
              Create a team, add players, collect their sizes with a shareable link, and order matching kits.
              Only the team manager can edit a team.
            </p>
          </div>
          <Button variant="primary" leftIcon={<Plus size={16} />} onClick={() => setShowCreate(true)}>
            Create team
          </Button>
        </div>

        {notice && (
          <Alert variant={notice.type} className="mt-6">
            {notice.text}
          </Alert>
        )}

        <div className="mt-8 grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-semibold text-navy">Your teams</h2>
            {loadingTeams && teams.length === 0 ? (
              <p className="text-sm text-steel">Loading teams…</p>
            ) : teams.length === 0 ? (
              <EmptyState
                icon={<Users size={32} />}
                title="No teams yet"
                description="Create your first team to start collecting player sizes and placing bulk orders."
                action={<Button variant="primary" leftIcon={<Plus size={14} />} onClick={() => setShowCreate(true)}>Create team</Button>}
              />
            ) : (
              teams.map((team) => (
                <Card
                  key={team.id}
                  hover
                  className={`p-4 flex items-center gap-4 cursor-pointer ${team.id === selectedTeamId ? "ring-2 ring-lime" : ""}`}
                  onClick={() => setSelectedTeamId(team.id)}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ background: team.primaryColour ?? "#101B2D" }}>
                    <Layers size={22} style={{ color: team.secondaryColour ?? "#C8F000" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-navy truncate">{team.name}</h3>
                      {team.sport && <Badge variant="outline" className="text-[10px]">{team.sport}</Badge>}
                      {team.access === "MEMBER" && <Badge variant="grey" className="text-[10px]">Player</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm text-steel">
                      {team.memberCount ?? 0} player{team.memberCount === 1 ? "" : "s"} · {team.sizesCollected ?? 0} sizes
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-steel shrink-0" />
                </Card>
              ))
            )}
          </div>

          <div className="space-y-5 lg:sticky lg:top-24 self-start">
            {selectedTeam ? (
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-navy text-sm">{selectedTeam.name}</h3>
                    <p className="text-xs text-steel">{selectedTeam.sport ?? "Team"} · {players.length} players</p>
                  </div>
                  <Badge variant={sizeCollectedCount === players.length && players.length ? "lime" : "grey"}>
                    {sizeCollectedCount}/{players.length} sizes
                  </Badge>
                </div>
                {isManager && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button variant="secondary" size="sm" leftIcon={<LinkIcon size={14} />} onClick={() => void shareCollectionLink()}>
                      Size link
                    </Button>
                    <Button asChild variant="primary" size="sm" leftIcon={<ShoppingBag size={14} />}>
                      <NextLink href={`/design-studio?team=${encodeURIComponent(selectedTeam.name)}`}>Design kit</NextLink>
                    </Button>
                  </div>
                )}
                {sizeLink && (
                  <div className="mt-3 rounded-xl bg-grey/40 p-3 text-xs">
                    <p className="font-semibold text-navy">Share this link with your players</p>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 truncate text-charcoal">{sizeLink.url}</code>
                      <button
                        onClick={() => void navigator.clipboard?.writeText(sizeLink.url)}
                        className="rounded-md p-1 text-navy hover:bg-white"
                        aria-label="Copy link"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                    <p className="mt-1 text-steel">
                      Expires {new Date(sizeLink.expiresAt).toLocaleDateString("en-IN")}. Creating a new link turns this one off.
                    </p>
                  </div>
                )}
              </Card>
            ) : (
              <Card className="p-4 text-center">
                <Users size={28} className="mx-auto text-navy/30 mb-2" />
                <p className="text-sm font-medium text-navy">Select a team</p>
                <p className="mt-1 text-xs text-steel">Choose a team to manage its players.</p>
              </Card>
            )}

            <Card className="p-4 bg-navy/5 border border-navy/10">
              <div className="flex items-start gap-3">
                <Shield size={18} className="text-navy shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-navy">Private to the team manager</h4>
                  <p className="mt-1 text-xs text-steel">
                    Only the manager can view contact details and edit the roster. Players who open a size link
                    see just the team name and enter their own details.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {selectedTeam && (
          <section className="mt-10 border-t border-grey/20 pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-navy">Player roster</h2>
                <p className="text-sm text-steel">
                  {players.length} player{players.length !== 1 ? "s" : ""} · {sizeCollectedCount} size{sizeCollectedCount !== 1 ? "s" : ""} collected
                </p>
              </div>
              {isManager && (
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" leftIcon={<Download size={14} />} onClick={exportCsv} disabled={!players.length}>
                    Export CSV
                  </Button>
                  <Button variant="secondary" size="sm" leftIcon={<Upload size={14} />} onClick={() => setImportCsv(true)}>
                    Import CSV
                  </Button>
                  <Button variant="primary" size="sm" leftIcon={<Plus size={14} />} onClick={() => setShowAddPlayer(true)}>
                    Add player
                  </Button>
                </div>
              )}
            </div>

            {loadingPlayers ? (
              <p className="mt-4 text-sm text-steel">Loading roster…</p>
            ) : players.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={<Users size={32} />}
                  title="No players yet"
                  description="Add players, import a CSV, or share a size link so players can add themselves."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-grey/20 text-navy font-semibold text-xs uppercase tracking-wider">
                      <th className="py-3 pr-4">Player</th>
                      <th className="py-3 pr-4">No.</th>
                      <th className="py-3 pr-4">Shirt size</th>
                      <th className="py-3 pr-4">Chest (in)</th>
                      <th className="py-3 pr-4">Waist (in)</th>
                      <th className="py-3 pr-4">Contact</th>
                      <th className="py-3 pl-4"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.map((player) => {
                      const editable = isManager || player.userId === user?.id;
                      return (
                        <tr key={player.id} className="border-b border-grey/10">
                          <td className="py-3 pr-4 font-medium text-navy">
                            {player.name}
                            {player.source === "SIZE_LINK" && <span className="ml-2 text-[10px] font-normal text-steel">via link</span>}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="inline-flex h-7 min-w-[2.5rem] items-center justify-center rounded-lg bg-navy px-2 text-white text-xs font-bold">
                              {player.jerseyNumber || "—"}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            {editable ? (
                              <Select
                                value={player.shirtSize ?? ""}
                                onChange={(e) => void savePlayer(player, { shirtSize: e.target.value })}
                                options={[{ value: "", label: "—" }, ...SIZES.map((s) => ({ value: s, label: s }))]}
                                className="w-20"
                                aria-label={`Shirt size for ${player.name}`}
                              />
                            ) : (
                              player.shirtSize ?? "—"
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            {editable ? (
                              <Input
                                defaultValue={player.chestSize ?? ""}
                                onBlur={(e) => e.target.value !== (player.chestSize ?? "") && void savePlayer(player, { chestSize: e.target.value })}
                                placeholder="—"
                                className="w-20 h-8 text-center text-xs"
                                aria-label={`Chest for ${player.name}`}
                              />
                            ) : (
                              player.chestSize ?? "—"
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            {editable ? (
                              <Input
                                defaultValue={player.waistSize ?? ""}
                                onBlur={(e) => e.target.value !== (player.waistSize ?? "") && void savePlayer(player, { waistSize: e.target.value })}
                                placeholder="—"
                                className="w-20 h-8 text-center text-xs"
                                aria-label={`Waist for ${player.name}`}
                              />
                            ) : (
                              player.waistSize ?? "—"
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            {player.email && <div className="font-medium text-charcoal">{player.email}</div>}
                            {player.phone && <div className="text-steel">{player.phone}</div>}
                          </td>
                          <td className="py-3 pl-4">
                            {isManager && (
                              <button onClick={() => void removePlayer(player)} className="text-xs text-red-600 hover:text-red-700 underline">
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {showCreate && (
          <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="create-team-title">
            <Card className="max-w-md w-full p-6 shadow-2xl">
              <h2 id="create-team-title" className="text-lg font-bold text-navy mb-4">Create team</h2>
              <div className="space-y-4">
                <Input label="Team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. DEO Cricket U16" autoFocus />
                <Select label="Sport" value={teamSport} onChange={(e) => setTeamSport(e.target.value)} options={TEAM_SPORTS.map((s) => ({ value: s, label: s }))} />
                <Select
                  label="Team type"
                  value={teamType}
                  onChange={(e) => setTeamType(e.target.value)}
                  options={[
                    { value: "SCHOOL", label: "School" },
                    { value: "COLLEGE", label: "College" },
                    { value: "CLUB", label: "Club" },
                    { value: "ACADEMY", label: "Academy" },
                    { value: "CORPORATE", label: "Corporate" },
                    { value: "OTHER", label: "Other" },
                  ]}
                />
                <div className="flex gap-3 pt-2">
                  <Button variant="secondary" fullWidth onClick={() => setShowCreate(false)}>Cancel</Button>
                  <Button variant="primary" fullWidth onClick={() => void createTeam()} isLoading={creating} disabled={teamName.trim().length < 2}>Create</Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {showAddPlayer && (
          <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="add-player-title">
            <Card className="max-w-md w-full p-6 shadow-2xl">
              <h2 id="add-player-title" className="text-lg font-bold text-navy mb-4">Add player</h2>
              <div className="space-y-4">
                <Input label="Name" value={newPlayer.name} onChange={(e) => setNewPlayer((p) => ({ ...p, name: e.target.value }))} placeholder="Full name" autoFocus />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Jersey number" inputMode="numeric" value={newPlayer.jerseyNumber} onChange={(e) => setNewPlayer((p) => ({ ...p, jerseyNumber: e.target.value }))} placeholder="e.g. 7" />
                  <Select label="Shirt size" value={newPlayer.shirtSize} onChange={(e) => setNewPlayer((p) => ({ ...p, shirtSize: e.target.value }))} options={SIZES.map((s) => ({ value: s, label: s }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Email" type="email" value={newPlayer.email} onChange={(e) => setNewPlayer((p) => ({ ...p, email: e.target.value }))} placeholder="Optional" />
                  <Input label="Phone" value={newPlayer.phone} onChange={(e) => setNewPlayer((p) => ({ ...p, phone: e.target.value }))} placeholder="Optional" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Chest (inches)" value={newPlayer.chestSize} onChange={(e) => setNewPlayer((p) => ({ ...p, chestSize: e.target.value }))} placeholder="Optional" />
                  <Input label="Waist (inches)" value={newPlayer.waistSize} onChange={(e) => setNewPlayer((p) => ({ ...p, waistSize: e.target.value }))} placeholder="Optional" />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="secondary" fullWidth onClick={() => setShowAddPlayer(false)}>Cancel</Button>
                  <Button variant="primary" fullWidth onClick={() => void addPlayer()} isLoading={savingPlayer} disabled={newPlayer.name.trim().length < 2}>Add player</Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {importCsv && (
          <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="import-title">
            <Card className="max-w-md w-full p-6 shadow-2xl">
              <h2 id="import-title" className="text-lg font-bold text-navy mb-4">Import players from CSV</h2>
              <p className="text-sm text-steel mb-4">
                Paste rows with a header line. Columns: name, jersey number, shirt size, chest, waist, email, phone.
              </p>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={8}
                aria-label="CSV rows"
                className="w-full rounded-xl border border-grey/70 bg-white px-4 py-3 text-sm text-charcoal font-mono placeholder:text-steel resize-y focus:outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
                placeholder={"name,jersey number,shirt size,chest,waist,email,phone\nRahul Mehta,7,M,36,30,rahul@example.in,9876500001"}
              />
              <p className="mt-2 text-xs text-steel">{parsedCsv.length} player{parsedCsv.length === 1 ? "" : "s"} detected</p>
              <div className="flex gap-3 mt-4">
                <Button variant="secondary" fullWidth onClick={() => setImportCsv(false)}>Cancel</Button>
                <Button variant="primary" fullWidth leftIcon={<Upload size={14} />} onClick={() => void handleImportCsv()} isLoading={importing} disabled={!parsedCsv.length}>
                  Import
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </main>
  );
}
