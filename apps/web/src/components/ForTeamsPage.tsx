"use client";

import { useState } from "react";
import { Users, Plus, Upload, Download, Link, ShoppingBag, Check, AlertCircle, ChevronRight, Shield, Layers, FileText } from "lucide-react";
import { Button, Input, Select, Badge, Card, Alert, EmptyState, formatPrice } from "@/lib/ui";

interface Player {
  id: string;
  name: string;
  email: string;
  phone: string;
  jerseyNumber: string;
  shirtSize: string;
  chestSize: string;
  waistSize: string;
}

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const TEAM_SPORTS = ["Cricket", "Football", "Basketball", "Volleyball", "Kabaddi", "Badminton", "Kho Kho", "Other"];

export function ForTeamsPage() {
  const [teams, setTeams] = useState<Array<{ id: string; name: string; sport: string; members: number; status: string }>>([
    { id: "t1", name: "DEO Cricket Boys U16", sport: "Cricket", members: 16, status: "Active" },
    { id: "t2", name: "DEO Football Girls U14", sport: "Football", members: 14, status: "Active" },
    { id: "t3", name: "Metros A", sport: "Cricket", members: 18, status: "Active" },
  ]);

  const [showCreate, setShowCreate] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [teamSport, setTeamSport] = useState("Cricket");
  const [teamType, setTeamType] = useState("SCHOOL");

  // Player roster for selected team
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [players, setPlayers] = useState<Player[]>([
    { id: "p1", name: "Rahul Mehta", email: "rahul@deo.school", phone: "+91 98765 00001", jerseyNumber: "7", shirtSize: "M", chestSize: "36", waistSize: "30" },
    { id: "p2", name: "Amit Desai", email: "amit@deo.school", phone: "+91 98765 00002", jerseyNumber: "11", shirtSize: "L", chestSize: "38", waistSize: "32" },
    { id: "p3", name: "Sneha Reddy", email: "sneha@deo.school", phone: "+91 98765 00003", jerseyNumber: "23", shirtSize: "S", chestSize: "34", waistSize: "28" },
    { id: "p4", name: "Karthik Nair", email: "karthik@deo.school", phone: "+91 98765 00004", jerseyNumber: "1", shirtSize: "M", chestSize: "36", waistSize: "30" },
    { id: "p5", name: "Priya Banerjee", email: "priya@deo.school", phone: "+91 98765 00005", jerseyNumber: "42", shirtSize: "XS", chestSize: "32", waistSize: "26" },
  ]);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [importCsv, setImportCsv] = useState(false);

  // Add player form
  const [newPlayer, setNewPlayer] = useState<Omit<Player, "id">>({
    name: "", email: "", phone: "", jerseyNumber: "", shirtSize: "M", chestSize: "", waistSize: "",
  });
  const [csvText, setCsvText] = useState("");

  const selectedTeam = teams.find((t) => t.id === selectedTeamId);

  const createTeam = () => {
    if (!teamName.trim()) return;
    const id = `t${Date.now()}`;
    setTeams((prev) => [...prev, { id, name: teamName.trim(), sport: teamSport, members: 0, status: "Active" }]);
    setSelectedTeamId(id);
    setPlayers([]);
    setShowCreate(false);
    setTeamName("");
  };

  const addPlayer = () => {
    if (!newPlayer.name.trim() || !newPlayer.jerseyNumber.trim()) return;
    const id = `p${Date.now()}`;
    setPlayers((prev) => [...prev, { ...newPlayer, id }]);
    setNewPlayer({ name: "", email: "", phone: "", jerseyNumber: "", shirtSize: "M", chestSize: "", waistSize: "" });
    setShowAddPlayer(false);
  };

  const removePlayer = (id: string) => {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const handleImportCsv = () => {
    // In production: parse CSV and upsert players. Here we do a simple line-based parse.
    const lines = csvText.trim().split("\n").filter(Boolean);
    if (lines.length < 2) return;
    const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const bodies = lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim());
      const row: Record<string, string> = {};
      header.forEach((h, i) => (row[h] = values[i] ?? ""));
      return row;
    });

    const next: Player[] = [];
    bodies.forEach((row) => {
      const name = row.name || row.player || "";
      const jersey = row["jersey number"] || row.jersey || row.number || "";
      if (!name || !jersey) return;
      next.push({
        id: `p${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        email: row.email || "",
        phone: row.phone || "",
        jerseyNumber: jersey,
        shirtSize: row["shirt size"] || row.shirt || row.size || "M",
        chestSize: row.chest || "",
        waistSize: row.waist || "",
      });
    });

    if (next.length) {
      setPlayers((prev) => [...prev, ...next]);
      setImportCsv(false);
      setCsvText("");
    }
  };

  const shareCollectionLink = () => {
    // In production: generate a signed size collection link scoped to the team
    const url = `${window.location.origin}/collect-sizes?team=${selectedTeamId}`;
    navigator.clipboard?.writeText(url).then(
      () => setAlertMessage({ type: "success", text: "Size collection link copied to clipboard." }),
      () => setAlertMessage({ type: "info", text: "Share this link with team members: " + url })
    );
  };

  const [alertMessage, setAlertMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const sizeCollectedCount = players.filter((p) => p.shirtSize && p.shirtSize !== "").length;

  return (
    <main className="pt-20 pb-16 bg-white min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="lime">For Teams</Badge>
            <h1 className="mt-3 text-3xl font-bold text-navy">Manage your team</h1>
            <p className="mt-2 text-steel max-w-xl">
              Create a team, add players, collect their sizes, and place a bulk order for custom
              jerseys and kits. Only team managers can view and edit a team.
            </p>
          </div>
          <Button variant="primary" leftIcon={<Plus size={16} />} onClick={() => setShowCreate(true)}>
            Create Team
          </Button>
        </div>

        <div className="mt-8 grid lg:grid-cols-3 gap-6">
          {/* Team list */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-navy">Your teams</h2>
              <Button variant="ghost" size="sm" leftIcon={<Download size={14} />} onClick={() => setImportCsv(true)}>
                <Upload size={14} />
                Import CSV
              </Button>
            </div>

            {teams.length === 0 ? (
              <EmptyState
                icon={<Users size={32} />}
                title="No teams yet"
                description="Create your first team to start collecting player sizes and placing bulk orders."
                action={<Button variant="primary" leftIcon={<Plus size={14} />} onClick={() => setShowCreate(true)}>Create Team</Button>}
              />
            ) : (
              teams.map((team) => (
                <Card key={team.id} hover className="p-4 flex items-center gap-4 cursor-pointer" onClick={() => setSelectedTeamId(team.id)}>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy/5">
                    <Layers size={22} className="text-navy" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-navy truncate">{team.name}</h3>
                      <Badge variant="outline" className="text-[10px]">{team.sport}</Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-steel">
                      {team.members} player{team.members !== 1 ? "s" : ""} · {team.status}
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-steel shrink-0" />
                </Card>
              ))
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5 lg:sticky lg:top-24">
            {/* Selected team summary */}
            {selectedTeam && (
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-navy text-sm">{selectedTeam.name}</h3>
                    <p className="text-xs text-steel">{selectedTeam.sport} · {players.length} players</p>
                  </div>
                  <Badge variant={sizeCollectedCount === players.length && players.length ? "lime" : "grey"}>
                    {sizeCollectedCount}/{players.length} sizes
                  </Badge>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" size="sm" fullWidth leftIcon={<Link size={14} />} onClick={shareCollectionLink}>
                    Share size link
                  </Button>
                  <Button variant="primary" size="sm" fullWidth leftIcon={<ShoppingBag size={14} />}>
                    Review bulk order
                  </Button>
                </div>
                {alertMessage && (
                  <Alert
                    variant={alertMessage.type === "success" ? "success" : alertMessage.type === "error" ? "error" : "info"}
                    className="mt-3 text-xs"
                    title={undefined}
                  >
                    {alertMessage.text}
                  </Alert>
                )}
              </Card>
            )}

            {!selectedTeam && (
              <Card className="p-4 text-center">
                <Users size={28} className="mx-auto text-navy/30 mb-2" />
                <p className="text-sm font-medium text-navy">Select a team</p>
                <p className="mt-1 text-xs text-steel">Choose a team from the list to manage players.</p>
              </Card>
            )}

            {/* Team managers notice */}
            <Card className="p-4 bg-navy/5 border border-navy/10">
              <div className="flex items-start gap-3">
                <Shield size={18} className="text-navy shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-navy">Team managers only</h4>
                  <p className="mt-1 text-xs text-steel">
                    Only assigned team managers can view and edit this team. Player size data is
                    collected through a shared link and visible only to authorised managers.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Player roster */}
        {selectedTeam && (
          <section className="mt-10 border-t border-grey/20 pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-navy">Player roster</h2>
                <p className="text-sm text-steel">{players.length} player{players.length !== 1 ? "s" : ""} · {sizeCollectedCount} size{sizeCollectedCount !== 1 ? "s" : ""} collected</p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" leftIcon={<Download size={14} />} onClick={() => setImportCsv(true)}>
                  Import CSV
                </Button>
                <Button variant="primary" size="sm" leftIcon={<Plus size={14} />} onClick={() => setShowAddPlayer(true)}>
                  Add Player
                </Button>
              </div>
            </div>

            {players.length === 0 ? (
              <EmptyState
                icon={<Users size={32} />}
                title="No players yet"
                description="Add players manually, import a CSV, or share a size collection link."
                action={
                  <div className="flex gap-2">
                    <Button variant="primary" leftIcon={<Plus size={14} />} onClick={() => setShowAddPlayer(true)}>Add Player</Button>
                    <Button variant="secondary" leftIcon={<Upload size={14} />} onClick={() => setImportCsv(true)}>Import CSV</Button>
                  </div>
                }
              />
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-grey/20 text-navy font-semibold text-xs uppercase tracking-wider">
                      <th className="py-3 pr-4">Player</th>
                      <th className="py-3 pr-4">Jersey No.</th>
                      <th className="py-3 pr-4">Shirt Size</th>
                      <th className="py-3 pr-4">Chest (in)</th>
                      <th className="py-3 pr-4">Waist (in)</th>
                      <th className="py-3 pr-4">Email / Phone</th>
                      <th className="py-3 pl-4"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.map((player) => (
                      <tr key={player.id} className="border-b border-grey/10">
                        <td className="py-3 pr-4 font-medium text-navy">{player.name}</td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex h-7 min-w-[3rem] items-center justify-center rounded-lg bg-navy text-white text-xs font-bold">
                            {player.jerseyNumber}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <Select
                            value={player.shirtSize}
                            onChange={(e) =>
                              setPlayers((prev) =>
                                prev.map((p) => (p.id === player.id ? { ...p, shirtSize: e.target.value } : p))
                              )
                            }
                            options={SIZES.map((s) => ({ value: s, label: s }))}
                            className="w-20"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <Input
                            value={player.chestSize}
                            onChange={(e) =>
                              setPlayers((prev) =>
                                prev.map((p) => (p.id === player.id ? { ...p, chestSize: e.target.value } : p))
                              )
                            }
                            placeholder="—"
                            className="w-20 h-8 text-center text-xs"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <Input
                            value={player.waistSize}
                            onChange={(e) =>
                              setPlayers((prev) =>
                                prev.map((p) => (p.id === player.id ? { ...p, waistSize: e.target.value } : p))
                              )
                            }
                            placeholder="—"
                            className="w-20 h-8 text-center text-xs"
                          />
                        </td>
                        <td className="py-3 pr-4 text-steel text-xs">
                          {player.email && <div className="font-medium text-charcoal">{player.email}</div>}
                          {player.phone && <div className="text-steel">{player.phone}</div>}
                        </td>
                        <td className="py-3 pl-4">
                          <button
                            onClick={() => removePlayer(player.id)}
                            className="text-xs text-red-600 hover:text-red-700 underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Create team modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
            <Card className="max-w-md w-full p-6 shadow-2xl">
              <h2 className="text-lg font-bold text-navy mb-4">Create Team</h2>
              <div className="space-y-4">
                <Input label="Team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. DEO Cricket U16" />
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-charcoal">Sport</label>
                  <Select value={teamSport} onChange={(e) => setTeamSport(e.target.value)} options={TEAM_SPORTS.map((s) => ({ value: s, label: s }))} />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-charcoal">Team type</label>
                  <Select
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
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="secondary" fullWidth onClick={() => setShowCreate(false)}>Cancel</Button>
                  <Button variant="primary" fullWidth onClick={createTeam} disabled={!teamName.trim()}>Create</Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Add player modal */}
        {showAddPlayer && (
          <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
            <Card className="max-w-md w-full p-6 shadow-2xl">
              <h2 className="text-lg font-bold text-navy mb-4">Add Player</h2>
              <div className="space-y-4">
                <Input label="Name" value={newPlayer.name} onChange={(e) => setNewPlayer((p) => ({ ...p, name: e.target.value }))} placeholder="Full name" />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Jersey number" value={newPlayer.jerseyNumber} onChange={(e) => setNewPlayer((p) => ({ ...p, jerseyNumber: e.target.value }))} placeholder="e.g. 7" />
                  <Select
                    label="Shirt size"
                    value={newPlayer.shirtSize}
                    onChange={(e) => setNewPlayer((p) => ({ ...p, shirtSize: e.target.value }))}
                    options={SIZES.map((s) => ({ value: s, label: s }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Email" type="email" value={newPlayer.email} onChange={(e) => setNewPlayer((p) => ({ ...p, email: e.target.value }))} placeholder="Optional" />
                  <Input label="Phone" value={newPlayer.phone} onChange={(e) => setNewPlayer((p) => ({ ...p, phone: e.target.value }))} placeholder="Optional" />
                </div>
                <Input label="Chest size (inches)" value={newPlayer.chestSize} onChange={(e) => setNewPlayer((p) => ({ ...p, chestSize: e.target.value }))} placeholder="Optional" />
                <Input label="Waist size (inches)" value={newPlayer.waistSize} onChange={(e) => setNewPlayer((p) => ({ ...p, waistSize: e.target.value }))} placeholder="Optional" />
                <div className="flex gap-3 pt-2">
                  <Button variant="secondary" fullWidth onClick={() => setShowAddPlayer(false)}>Cancel</Button>
                  <Button variant="primary" fullWidth onClick={addPlayer} disabled={!newPlayer.name.trim() || !newPlayer.jerseyNumber.trim()}>Add Player</Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Import CSV modal */}
        {importCsv && (
          <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
            <Card className="max-w-md w-full p-6 shadow-2xl">
              <h2 className="text-lg font-bold text-navy mb-4">Import Players via CSV</h2>
              <p className="text-sm text-steel mb-4">
                Paste CSV rows. Expected columns: name, jersey number, shirt size, chest, waist, email, phone.
                One player per line after the header.
              </p>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={8}
                className="w-full rounded-xl border border-grey/70 bg-white px-4 py-3 text-sm text-charcoal font-mono placeholder:text-steel resize-y focus:outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
                placeholder="name,jersey number,shirt size,chest,waist,email,phone&#10;Rahul Mehta,7,M,36,30,rahul@deo.school,+91 98765 00001"
              />
              <div className="flex gap-3 mt-4">
                <Button variant="secondary" fullWidth onClick={() => setImportCsv(false)}>Cancel</Button>
                <Button variant="primary" fullWidth leftIcon={<Upload size={14} />} onClick={handleImportCsv}>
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
