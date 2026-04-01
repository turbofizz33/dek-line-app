import { useState } from "react";

const CYCLONES_LOGO = "/mnt/user-data/uploads/att.jpeg";

const DEFAULT_TEAMS = [
  {
    id: "cyclones",
    name: "Cyclones",
    primaryColor: "#132f38",
    secondaryColor: "#2a7b88",
    accentColor: "#7ecfd6",
    textAccent: "#a8e4ea",
    players: [
      { id: "p1", name: "Alex Tremblay", number: 10 },
      { id: "p2", name: "Marc Bouchard", number: 7 },
      { id: "p3", name: "Luc Gagnon", number: 21 },
      { id: "p4", name: "Simon Pelletier", number: 4 },
      { id: "p5", name: "David Roy", number: 15 },
      { id: "p6", name: "Éric Lavoie", number: 33 },
      { id: "p7", name: "Jean Côté", number: 8 },
      { id: "p8", name: "Patrick Morin", number: 12 },
    ],
  },
];

const VIEWS = {
  TEAMS: "teams", ROSTER: "roster", MATCH: "match", STATS: "stats",
  ADD_PLAYER: "add_player", ADD_TEAM: "add_team", EDIT_PLAYER: "edit_player",
  SCHEDULE: "schedule",
};

const Icons = {
  back: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>,
  plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>,
  stats: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
  play: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>,
  edit: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  trash: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  undo: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 7v6h6M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6.69 3L3 13"/></svg>,
  goal: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10M12 2a15 15 0 0 0-4 10 15 15 0 0 0 4 10M2 12h20"/></svg>,
  calendar: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>,
};

export default function DekHockeyApp() {
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [view, setView] = useState(VIEWS.TEAMS);
  const [matchStats, setMatchStats] = useState({});
  const [onIce, setOnIce] = useState([]);
  const [score, setScore] = useState({ us: 0, them: 0 });
  const [eventLog, setEventLog] = useState([]);
  const [newPlayer, setNewPlayer] = useState({ name: "", number: "" });
  const [newTeam, setNewTeam] = useState({ name: "", primaryColor: "#132f38", secondaryColor: "#2a7b88" });
  const [editPlayer, setEditPlayer] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [penaltyPlayer, setPenaltyPlayer] = useState(null);
  const [penaltyMinutes, setPenaltyMinutes] = useState(1);
  const [calendarUrl, setCalendarUrl] = useState("webcal://admin.nbhpa.com/sites/calendar.php?nbhpa_player_id=168608");
  const [scheduleEvents, setScheduleEvents] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState(null);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId);
  const tc = selectedTeam || { primaryColor: "#132f38", secondaryColor: "#2a7b88", accentColor: "#7ecfd6", textAccent: "#a8e4ea" };

  const selectTeam = (id) => { setSelectedTeamId(id); setView(VIEWS.ROSTER); };

  const startMatch = () => {
    if (!selectedTeam) return;
    const stats = {};
    selectedTeam.players.forEach((p) => { stats[p.id] = { goals: 0, assists: 0, plusMinus: 0, pim: 0 }; });
    setMatchStats(stats); setOnIce([]); setScore({ us: 0, them: 0 });
    setEventLog([]); setView(VIEWS.MATCH);
  };

  const toggleOnIce = (playerId) => {
    setOnIce((prev) => {
      if (prev.includes(playerId)) return prev.filter((id) => id !== playerId);
      if (prev.length >= 4) return prev;
      return [...prev, playerId];
    });
  };

  const recordGoalFor = (scorerId) => {
    setMatchStats((prev) => {
      const next = { ...prev };
      next[scorerId] = { ...next[scorerId], goals: next[scorerId].goals + 1 };
      onIce.forEach((pid) => { next[pid] = { ...next[pid], plusMinus: next[pid].plusMinus + 1 }; });
      return next;
    });
    setScore((s) => ({ ...s, us: s.us + 1 }));
    const player = selectedTeam.players.find((p) => p.id === scorerId);
    setEventLog((prev) => [{ type: "goal_for", player: player?.name, playerNum: player?.number, time: new Date().toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" }), onIce: [...onIce] }, ...prev]);
  };

  const recordAssist = (playerId) => {
    setMatchStats((prev) => {
      const next = { ...prev };
      next[playerId] = { ...next[playerId], assists: next[playerId].assists + 1 };
      return next;
    });
    const player = selectedTeam.players.find((p) => p.id === playerId);
    setEventLog((prev) => [{ type: "assist", player: player?.name, playerNum: player?.number, time: new Date().toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" }) }, ...prev]);
  };

  const recordGoalAgainst = () => {
    setMatchStats((prev) => {
      const next = { ...prev };
      onIce.forEach((pid) => { next[pid] = { ...next[pid], plusMinus: next[pid].plusMinus - 1 }; });
      return next;
    });
    setScore((s) => ({ ...s, them: s.them + 1 }));
    setEventLog((prev) => [{ type: "goal_against", time: new Date().toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" }), onIce: [...onIce] }, ...prev]);
  };

  const recordPenalty = (playerId, minutes) => {
    setMatchStats((prev) => {
      const next = { ...prev };
      next[playerId] = { ...next[playerId], pim: next[playerId].pim + minutes };
      return next;
    });
    const player = selectedTeam.players.find((p) => p.id === playerId);
    setEventLog((prev) => [{ type: "penalty", player: player?.name, playerNum: player?.number, minutes, time: new Date().toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" }) }, ...prev]);
    setPenaltyPlayer(null);
  };

  const undoLast = () => {
    if (eventLog.length === 0) return;
    const last = eventLog[0];
    if (last.type === "goal_for") {
      const player = selectedTeam.players.find((p) => p.name === last.player);
      if (player) {
        setMatchStats((prev) => {
          const next = { ...prev };
          next[player.id] = { ...next[player.id], goals: next[player.id].goals - 1 };
          last.onIce.forEach((pid) => { if (next[pid]) next[pid] = { ...next[pid], plusMinus: next[pid].plusMinus - 1 }; });
          return next;
        });
      }
      setScore((s) => ({ ...s, us: Math.max(0, s.us - 1) }));
    } else if (last.type === "goal_against") {
      setMatchStats((prev) => {
        const next = { ...prev };
        last.onIce.forEach((pid) => { if (next[pid]) next[pid] = { ...next[pid], plusMinus: next[pid].plusMinus + 1 }; });
        return next;
      });
      setScore((s) => ({ ...s, them: Math.max(0, s.them - 1) }));
    } else if (last.type === "penalty") {
      const player = selectedTeam.players.find((p) => p.name === last.player);
      if (player) {
        setMatchStats((prev) => {
          const next = { ...prev };
          next[player.id] = { ...next[player.id], pim: next[player.id].pim - last.minutes };
          return next;
        });
      }
    } else if (last.type === "assist") {
      const player = selectedTeam.players.find((p) => p.name === last.player);
      if (player) {
        setMatchStats((prev) => {
          const next = { ...prev };
          next[player.id] = { ...next[player.id], assists: next[player.id].assists - 1 };
          return next;
        });
      }
    }
    setEventLog((prev) => prev.slice(1));
  };

  const addPlayer = () => {
    if (!newPlayer.name.trim() || !newPlayer.number) return;
    const id = `p_${Date.now()}`;
    setTeams((prev) => prev.map((t) => t.id === selectedTeamId ? { ...t, players: [...t.players, { id, name: newPlayer.name.trim(), number: parseInt(newPlayer.number) }] } : t));
    setNewPlayer({ name: "", number: "" }); setView(VIEWS.ROSTER);
  };

  const updatePlayer = () => {
    if (!editPlayer || !editPlayer.name.trim()) return;
    setTeams((prev) => prev.map((t) => t.id === selectedTeamId ? { ...t, players: t.players.map((p) => p.id === editPlayer.id ? { ...p, name: editPlayer.name.trim(), number: parseInt(editPlayer.number) } : p) } : t));
    setEditPlayer(null); setView(VIEWS.ROSTER);
  };

  const deletePlayer = (playerId) => {
    setTeams((prev) => prev.map((t) => t.id === selectedTeamId ? { ...t, players: t.players.filter((p) => p.id !== playerId) } : t));
    setConfirmDelete(null);
  };

  const addTeam = () => {
    if (!newTeam.name.trim()) return;
    const id = `team_${Date.now()}`;
    setTeams((prev) => [...prev, { id, name: newTeam.name.trim(), primaryColor: newTeam.primaryColor, secondaryColor: newTeam.secondaryColor, accentColor: "#7ecfd6", textAccent: "#a8e4ea", players: [] }]);
    setNewTeam({ name: "", primaryColor: "#132f38", secondaryColor: "#2a7b88" }); setView(VIEWS.TEAMS);
  };

  // iCal parser — prêt pour Phase 2 (Next.js proxy)
  const parseICalData = (icsText) => {
    const events = [];
    const blocks = icsText.split("BEGIN:VEVENT");
    blocks.shift(); // remove preamble
    blocks.forEach((block) => {
      const get = (key) => {
        const re = new RegExp(`${key}[^:]*:(.+)`, "m");
        const m = block.match(re);
        return m ? m[1].trim() : "";
      };
      const dtStart = get("DTSTART");
      const dtEnd = get("DTEND");
      const summary = get("SUMMARY");
      const location = get("LOCATION");
      const description = get("DESCRIPTION");
      // Parse iCal date: 20260715T190000 or 20260715T190000Z
      const parseICalDate = (s) => {
        if (!s) return null;
        const clean = s.replace(/[^0-9T]/g, "");
        const y = clean.substring(0, 4), mo = clean.substring(4, 6), d = clean.substring(6, 8);
        const h = clean.substring(9, 11) || "00", mi = clean.substring(11, 13) || "00";
        return new Date(`${y}-${mo}-${d}T${h}:${mi}:00`);
      };
      if (dtStart && summary) {
        events.push({ start: parseICalDate(dtStart), end: parseICalDate(dtEnd), summary, location: location.replace(/\\,/g, ",").replace(/\\n/g, " "), description: description.replace(/\\n/g, " ") });
      }
    });
    return events.sort((a, b) => a.start - b.start);
  };

  const loadSchedule = async () => {
    setScheduleLoading(true);
    setScheduleError(null);
    try {
      // En prototype, on ne peut pas fetch un serveur externe depuis l'artifact
      // En Phase 2 (Next.js), on fera: const url = calendarUrl.replace("webcal://","https://");
      // const res = await fetch(`/api/proxy-ical?url=${encodeURIComponent(url)}`);
      // const text = await res.text();
      // setScheduleEvents(parseICalData(text));

      // Données de démo pour le prototype
      const now = new Date();
      const demoEvents = [
        { start: new Date(now.getTime() - 3 * 86400000), end: new Date(now.getTime() - 3 * 86400000 + 3600000), summary: "Cyclones vs Dragons", location: "Aréna Bois-de-Boulogne, Montréal" },
        { start: new Date(now.getTime() + 2 * 86400000), end: new Date(now.getTime() + 2 * 86400000 + 3600000), summary: "Cyclones vs Tornades", location: "Centre Sportif Claude-Robillard" },
        { start: new Date(now.getTime() + 7 * 86400000), end: new Date(now.getTime() + 7 * 86400000 + 3600000), summary: "Cyclones vs Requins", location: "Aréna Bois-de-Boulogne, Montréal" },
        { start: new Date(now.getTime() + 14 * 86400000), end: new Date(now.getTime() + 14 * 86400000 + 3600000), summary: "Cyclones vs Cobras", location: "Aréna Rodrigue-Gilbert, Laval" },
        { start: new Date(now.getTime() + 21 * 86400000), end: new Date(now.getTime() + 21 * 86400000 + 3600000), summary: "Cyclones vs Aigles", location: "Centre Sportif Claude-Robillard" },
        { start: new Date(now.getTime() + 28 * 86400000), end: new Date(now.getTime() + 28 * 86400000 + 3600000), summary: "Cyclones vs Dragons", location: "Aréna Bois-de-Boulogne, Montréal" },
      ];
      setScheduleEvents(demoEvents);
    } catch (e) {
      setScheduleError("Impossible de charger le calendrier. Vérifiez le lien.");
    }
    setScheduleLoading(false);
  };

  // ===== STYLES =====
  const font = `'Barlow Condensed', sans-serif`;

  const fontLink = <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,400;0,600;0,700;0,800;0,900;1,700;1,800;1,900&display=swap');
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    input[type=color]::-webkit-color-swatch-wrapper { padding: 0; }
    input[type=color]::-webkit-color-swatch { border: none; border-radius: 6px; }
    @keyframes slideUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
    @keyframes pulseRing { 0%,100% { box-shadow: 0 0 0 0 ${tc.accentColor || "#7ecfd6"}55; } 50% { box-shadow: 0 0 0 6px ${tc.accentColor || "#7ecfd6"}00; } }
  `}</style>;

  const s = {
    app: { fontFamily: font, background: `linear-gradient(170deg, ${tc.primaryColor} 0%, #070d10 100%)`, color: "#e0f0f3", minHeight: "100vh", maxWidth: 480, margin: "0 auto", position: "relative" },
    hdr: { background: tc.primaryColor, padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, borderBottom: `2px solid ${tc.secondaryColor}88`, position: "sticky", top: 0, zIndex: 20 },
    hdrTitle: { fontSize: 20, fontWeight: 900, letterSpacing: "1.5px", textTransform: "uppercase", fontStyle: "italic", flex: 1 },
    back: { background: `${tc.secondaryColor}33`, border: "none", color: tc.accentColor || "#7ecfd6", borderRadius: 8, padding: "8px 10px", cursor: "pointer", display: "flex", alignItems: "center" },
    body: { padding: "16px 16px 100px", position: "relative", zIndex: 1 },
    sec: { marginBottom: 24 },
    secTitle: { fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "2.5px", color: tc.accentColor || "#7ecfd6", marginBottom: 12, opacity: 0.75 },
    card: { background: `linear-gradient(135deg, ${tc.secondaryColor}18, ${tc.primaryColor}cc)`, borderRadius: 14, padding: 16, marginBottom: 10, border: `1px solid ${tc.secondaryColor}30`, cursor: "pointer", animation: "slideUp 0.3s ease" },
    btn: (bg, full) => ({ background: `linear-gradient(135deg, ${bg || tc.secondaryColor}, ${(bg || tc.secondaryColor)}bb)`, color: "#fff", border: "none", borderRadius: 12, padding: "14px 20px", fontSize: 15, fontWeight: 800, cursor: "pointer", width: full ? "100%" : "auto", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, letterSpacing: "0.8px", fontFamily: font, textTransform: "uppercase", fontStyle: "italic", boxShadow: `0 4px 20px ${bg || tc.secondaryColor}33` }),
    btnSm: (bg) => ({ background: bg || `${tc.secondaryColor}33`, color: "#fff", border: "none", borderRadius: 10, padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: font }),
    input: { background: `${tc.primaryColor}cc`, border: `1px solid ${tc.secondaryColor}55`, borderRadius: 12, padding: "14px 16px", color: "#e0f0f3", fontSize: 16, width: "100%", boxSizing: "border-box", fontFamily: font, outline: "none" },
    label: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "1.5px", color: tc.accentColor || "#7ecfd6", marginBottom: 8, display: "block" },
    pRow: { display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: `1px solid ${tc.secondaryColor}12` },
    num: { background: `linear-gradient(135deg, ${tc.secondaryColor}, ${tc.secondaryColor}aa)`, color: "#fff", width: 42, height: 42, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 17, flexShrink: 0, fontStyle: "italic", boxShadow: `0 2px 8px ${tc.secondaryColor}44` },
    onIceSlot: (filled) => ({ width: 62, height: 62, borderRadius: "50%", border: `2px ${filled ? "solid" : "dashed"} ${filled ? (tc.accentColor || "#7ecfd6") : tc.secondaryColor + "33"}`, background: filled ? `${tc.secondaryColor}55` : `${tc.primaryColor}88`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 20, color: filled ? "#fff" : `${tc.secondaryColor}44`, fontStyle: "italic", animation: filled ? "pulseRing 2s infinite" : "none", transition: "all 0.2s" }),
    scoreboard: { display: "flex", alignItems: "center", justifyContent: "center", gap: 20, padding: "22px 16px", background: `linear-gradient(135deg, ${tc.primaryColor}ee, ${tc.secondaryColor}15)`, borderRadius: 20, marginBottom: 16, border: `1px solid ${tc.secondaryColor}25`, position: "relative", overflow: "hidden" },
    scoreNum: { fontSize: 54, fontWeight: 900, lineHeight: 1, fontStyle: "italic" },
    scoreLbl: { fontSize: 11, textTransform: "uppercase", letterSpacing: "2px", color: tc.accentColor || "#7ecfd6", fontWeight: 800 },
    tab: (on) => ({ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", fontWeight: 800, fontSize: 11, cursor: "pointer", fontFamily: font, letterSpacing: "1.2px", textTransform: "uppercase", background: on ? `linear-gradient(135deg, ${tc.secondaryColor}, ${tc.secondaryColor}bb)` : "transparent", color: on ? "#fff" : `${tc.accentColor || "#7ecfd6"}77`, boxShadow: on ? `0 2px 12px ${tc.secondaryColor}44` : "none", transition: "all 0.2s" }),
    playerBtn: (isOn, dis) => ({ background: isOn ? `linear-gradient(135deg, ${tc.secondaryColor}, ${tc.accentColor || "#7ecfd6"}55)` : `${tc.primaryColor}cc`, border: `2px solid ${isOn ? (tc.accentColor || "#7ecfd6") : tc.secondaryColor + "25"}`, borderRadius: 14, padding: "14px 4px", color: "#fff", cursor: "pointer", fontFamily: font, textAlign: "center", opacity: dis ? 0.2 : 1, boxShadow: isOn ? `0 2px 14px ${tc.secondaryColor}66` : "none", transition: "all 0.15s" }),
    actBtn: (bg) => ({ background: `${bg}18`, border: `1px solid ${bg}44`, borderRadius: 14, padding: "14px 4px", color: "#fff", cursor: "pointer", fontFamily: font, textAlign: "center", transition: "all 0.15s" }),
    thCell: { textAlign: "center", fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px", color: tc.accentColor || "#7ecfd6", padding: "10px 6px" },
    tdCell: { textAlign: "center", padding: "12px 6px", fontSize: 16, fontWeight: 700 },
    evtItem: { display: "flex", gap: 10, alignItems: "flex-start", padding: "10px 0", borderBottom: `1px solid ${tc.secondaryColor}0a`, fontSize: 13, animation: "slideUp 0.2s ease" },
    evtDot: (c) => ({ width: 10, height: 10, borderRadius: "50%", background: c, marginTop: 4, flexShrink: 0, boxShadow: `0 0 6px ${c}66` }),
  };

  const TeamLogo = ({ size = 48 }) => (
    <div style={{ width: size, height: size, borderRadius: "50%", overflow: "hidden", background: tc.secondaryColor, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${tc.accentColor || "#7ecfd6"}33` }}>
      <img src={CYCLONES_LOGO} alt="" style={{ width: "130%", height: "130%", objectFit: "cover" }} onError={(e) => { e.target.style.display = "none"; }} />
    </div>
  );

  // ===== TEAM LIST =====
  const TeamsView = () => (
    <>
      <div style={s.hdr}>
        <span style={{ color: tc.accentColor || "#7ecfd6", display: "flex" }}>{Icons.goal}</span>
        <span style={s.hdrTitle}>Dek Hockey Stats</span>
      </div>
      <div style={s.body}>
        <div style={s.sec}>
          <div style={s.secTitle}>Mes équipes</div>
          {teams.map((t) => (
            <div key={t.id} style={{ ...s.card, borderLeft: `4px solid ${t.accentColor || t.secondaryColor}` }} onClick={() => selectTeam(t.id)}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                {t.id === "cyclones" && <TeamLogo size={46} />}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 22, fontWeight: 900, textTransform: "uppercase", letterSpacing: "1px", fontStyle: "italic" }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: tc.accentColor || "#7ecfd6", marginTop: 2, fontWeight: 600 }}>{t.players.length} joueurs</div>
                </div>
                <div style={{ color: tc.accentColor || "#7ecfd6", opacity: 0.4, fontSize: 24 }}>›</div>
              </div>
            </div>
          ))}
        </div>
        <button style={s.btn(tc.secondaryColor, true)} onClick={() => setView(VIEWS.ADD_TEAM)}>{Icons.plus} Ajouter une équipe</button>
      </div>
    </>
  );

  // ===== ADD TEAM =====
  const AddTeamView = () => (
    <>
      <div style={s.hdr}>
        <button style={s.back} onClick={() => setView(VIEWS.TEAMS)}>{Icons.back}</button>
        <span style={s.hdrTitle}>Nouvelle équipe</span>
      </div>
      <div style={s.body}>
        <div style={{ marginBottom: 20 }}>
          <label style={s.label}>Nom</label>
          <input style={s.input} placeholder="Ex: Les Dragons" value={newTeam.name} onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })} />
        </div>
        <div style={{ display: "flex", gap: 16, marginBottom: 28 }}>
          <div style={{ flex: 1 }}>
            <label style={s.label}>Primaire</label>
            <input type="color" value={newTeam.primaryColor} onChange={(e) => setNewTeam({ ...newTeam, primaryColor: e.target.value })} style={{ width: 48, height: 40, border: "none", borderRadius: 8, cursor: "pointer" }} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={s.label}>Secondaire</label>
            <input type="color" value={newTeam.secondaryColor} onChange={(e) => setNewTeam({ ...newTeam, secondaryColor: e.target.value })} style={{ width: 48, height: 40, border: "none", borderRadius: 8, cursor: "pointer" }} />
          </div>
        </div>
        <button style={s.btn(newTeam.secondaryColor, true)} onClick={addTeam}>Créer l'équipe</button>
      </div>
    </>
  );

  // ===== ROSTER =====
  const RosterView = () => (
    <>
      <div style={s.hdr}>
        <button style={s.back} onClick={() => { setSelectedTeamId(null); setView(VIEWS.TEAMS); }}>{Icons.back}</button>
        {selectedTeam?.id === "cyclones" && <TeamLogo size={34} />}
        <span style={s.hdrTitle}>{selectedTeam?.name}</span>
      </div>
      <div style={s.body}>
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <button style={{ ...s.btn(tc.secondaryColor), flex: 1 }} onClick={startMatch}>{Icons.play} Match</button>
          <button style={{ ...s.btn(tc.primaryColor), flex: 1, border: `1px solid ${tc.secondaryColor}55`, boxShadow: "none" }} onClick={() => setView(VIEWS.STATS)}>{Icons.stats} Stats</button>
          <button style={{ ...s.btn(tc.primaryColor), flex: 1, border: `1px solid ${tc.secondaryColor}55`, boxShadow: "none" }} onClick={() => { setView(VIEWS.SCHEDULE); if (scheduleEvents.length === 0) loadSchedule(); }}>{Icons.calendar} Horaire</button>
        </div>
        <div style={s.sec}>
          <div style={s.secTitle}>Alignement · {selectedTeam?.players.length} joueurs</div>
          {selectedTeam?.players.sort((a, b) => a.number - b.number).map((p) => (
            <div key={p.id} style={s.pRow}>
              <div style={s.num}>{p.number}</div>
              <div style={{ flex: 1, fontWeight: 700, fontSize: 16 }}>{p.name}</div>
              <button style={{ ...s.back, padding: 6 }} onClick={() => { setEditPlayer({ ...p }); setView(VIEWS.EDIT_PLAYER); }}>{Icons.edit}</button>
              {confirmDelete === p.id ? (
                <div style={{ display: "flex", gap: 4 }}>
                  <button style={s.btnSm("#dc2626")} onClick={() => deletePlayer(p.id)}>Oui</button>
                  <button style={s.btnSm()} onClick={() => setConfirmDelete(null)}>Non</button>
                </div>
              ) : (
                <button style={{ ...s.back, padding: 6, color: "#f87171" }} onClick={() => setConfirmDelete(p.id)}>{Icons.trash}</button>
              )}
            </div>
          ))}
        </div>
        <button style={s.btn(tc.secondaryColor, true)} onClick={() => setView(VIEWS.ADD_PLAYER)}>{Icons.plus} Ajouter un joueur</button>
      </div>
    </>
  );

  // ===== PLAYER FORM =====
  const PlayerFormView = ({ isEdit }) => {
    const data = isEdit ? editPlayer : newPlayer;
    const setData = isEdit ? setEditPlayer : setNewPlayer;
    return (
      <>
        <div style={s.hdr}>
          <button style={s.back} onClick={() => setView(VIEWS.ROSTER)}>{Icons.back}</button>
          <span style={s.hdrTitle}>{isEdit ? "Modifier" : "Ajouter"} un joueur</span>
        </div>
        <div style={s.body}>
          <div style={{ marginBottom: 20 }}>
            <label style={s.label}>Nom</label>
            <input style={s.input} placeholder="Prénom Nom" value={data?.name || ""} onChange={(e) => setData({ ...data, name: e.target.value })} />
          </div>
          <div style={{ marginBottom: 28 }}>
            <label style={s.label}>Numéro</label>
            <input style={s.input} type="number" placeholder="Ex: 10" value={data?.number || ""} onChange={(e) => setData({ ...data, number: e.target.value })} />
          </div>
          <button style={s.btn(tc.secondaryColor, true)} onClick={isEdit ? updatePlayer : addPlayer}>{isEdit ? "Sauvegarder" : "Ajouter"}</button>
        </div>
      </>
    );
  };

  // ===== MATCH =====
  const [showLog, setShowLog] = useState(false);

  const MatchView = () => {
    const accent = tc.accentColor || "#7ecfd6";
    const sortedPlayers = selectedTeam?.players.slice().sort((a, b) => a.number - b.number) || [];

    return (
      <>
        <div style={s.hdr}>
          <button style={s.back} onClick={() => setView(VIEWS.ROSTER)}>{Icons.back}</button>
          {selectedTeam?.id === "cyclones" && <TeamLogo size={30} />}
          <span style={{ ...s.hdrTitle, fontSize: 16 }}>Match en cours</span>
          <button style={{ ...s.back, color: "#fbbf24" }} onClick={undoLast} title="Annuler">{Icons.undo}</button>
        </div>
        <div style={s.body}>
          {/* Scoreboard compact */}
          <div style={{ ...s.scoreboard, padding: "14px 16px", marginBottom: 12 }}>
            <div style={{ textAlign: "center", zIndex: 1 }}>
              <div style={{ ...s.scoreLbl, fontSize: 10 }}>{selectedTeam?.name}</div>
              <div style={{ ...s.scoreNum, fontSize: 42, color: accent }}>{score.us}</div>
            </div>
            <div style={{ fontSize: 18, fontWeight: 300, color: `${tc.secondaryColor}55`, zIndex: 1, fontStyle: "italic" }}>vs</div>
            <div style={{ textAlign: "center", zIndex: 1 }}>
              <div style={{ ...s.scoreLbl, fontSize: 10 }}>Adversaire</div>
              <div style={{ ...s.scoreNum, fontSize: 42 }}>{score.them}</div>
            </div>
          </div>

          {/* Column headers */}
          <div style={{ display: "grid", gridTemplateColumns: "28px 1fr 60px 60px 60px", gap: 0, alignItems: "center", padding: "6px 8px 4px", marginBottom: 2 }}>
            <div style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px", color: accent, opacity: 0.6 }}></div>
            <div style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px", color: accent, opacity: 0.6, paddingLeft: 4 }}>Joueur</div>
            <div style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px", color: accent, opacity: 0.6, textAlign: "center" }}>Sur jeu</div>
            <div style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px", color: "#4ade80", opacity: 0.8, textAlign: "center" }}>🥅</div>
            <div style={{ fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px", color: "#7dd3fc", opacity: 0.8, textAlign: "center" }}>🏒</div>
          </div>

          {/* Player rows */}
          <div style={s.sec}>
            {sortedPlayers.map((p) => {
              const isOn = onIce.includes(p.id);
              const stats = matchStats[p.id] || { goals: 0, assists: 0, plusMinus: 0, pim: 0 };
              const canToggle = isOn || onIce.length < 4;
              return (
                <div
                  key={p.id}
                  style={{
                    display: "grid", gridTemplateColumns: "28px 1fr 60px 60px 60px", gap: 0,
                    alignItems: "center", padding: "0 4px",
                    background: isOn ? `${tc.secondaryColor}22` : "transparent",
                    borderLeft: isOn ? `3px solid ${accent}` : "3px solid transparent",
                    borderBottom: `1px solid ${tc.secondaryColor}12`,
                    transition: "all 0.15s",
                  }}
                >
                  {/* Number */}
                  <div style={{ fontWeight: 900, fontSize: 16, fontStyle: "italic", color: isOn ? accent : `${accent}88`, textAlign: "center" }}>
                    {p.number}
                  </div>

                  {/* Name + mini stats */}
                  <div style={{ padding: "10px 4px", overflow: "hidden" }}>
                    <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                    {(stats.goals > 0 || stats.assists > 0 || stats.pim > 0) && (
                      <div style={{ fontSize: 10, color: `${accent}88`, marginTop: 1 }}>
                        {stats.goals > 0 && <span style={{ color: "#4ade80" }}>{stats.goals}B </span>}
                        {stats.assists > 0 && <span style={{ color: "#7dd3fc" }}>{stats.assists}A </span>}
                        <span style={{ color: stats.plusMinus > 0 ? "#4ade80" : stats.plusMinus < 0 ? "#f87171" : `${accent}66` }}>
                          {stats.plusMinus > 0 ? "+" : ""}{stats.plusMinus}
                        </span>
                        {stats.pim > 0 && <span style={{ color: "#fb923c" }}> {stats.pim}pim</span>}
                      </div>
                    )}
                  </div>

                  {/* Toggle on ice */}
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <button
                      onClick={() => canToggle && toggleOnIce(p.id)}
                      style={{
                        width: 40, height: 40, borderRadius: 10, border: "none", cursor: canToggle ? "pointer" : "default",
                        background: isOn ? `linear-gradient(135deg, ${tc.secondaryColor}, ${accent}66)` : `${tc.primaryColor}cc`,
                        border: isOn ? `2px solid ${accent}` : `2px solid ${tc.secondaryColor}25`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        opacity: canToggle ? 1 : 0.2,
                        boxShadow: isOn ? `0 0 10px ${tc.secondaryColor}66` : "none",
                        transition: "all 0.15s", fontFamily: font,
                      }}
                    >
                      <span style={{ fontSize: 18 }}>{isOn ? "✓" : ""}</span>
                    </button>
                  </div>

                  {/* Goal button */}
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <button
                      onClick={() => recordGoalFor(p.id)}
                      style={{
                        width: 40, height: 40, borderRadius: 10,
                        background: "#4ade8018", border: "1px solid #4ade8044",
                        color: "#4ade80", fontWeight: 900, fontSize: 20,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        fontFamily: font, transition: "all 0.1s",
                      }}
                    >
                      🥅
                    </button>
                  </div>

                  {/* Assist button */}
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <button
                      onClick={() => recordAssist(p.id)}
                      style={{
                        width: 40, height: 40, borderRadius: 10,
                        background: "#38bdf818", border: "1px solid #38bdf844",
                        color: "#7dd3fc", fontWeight: 900, fontSize: 18,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        fontFamily: font, transition: "all 0.1s",
                      }}
                    >
                      🏒
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sur la surface indicator */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0 12px", padding: "8px 12px", background: `${tc.secondaryColor}11`, borderRadius: 10 }}>
            <div style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1.5px", color: `${accent}88` }}>
              Sur le jeu ({onIce.length}/4)
            </div>
            <div style={{ display: "flex", gap: 6, flex: 1, justifyContent: "flex-end" }}>
              {onIce.map((pid) => {
                const player = selectedTeam?.players.find((p) => p.id === pid);
                return player ? (
                  <div key={pid} style={{ background: `${tc.secondaryColor}55`, borderRadius: 8, padding: "3px 8px", fontSize: 12, fontWeight: 800, fontStyle: "italic", color: "#fff", border: `1px solid ${accent}44` }}>
                    #{player.number}
                  </div>
                ) : null;
              })}
              {onIce.length === 0 && <div style={{ fontSize: 11, color: `${tc.secondaryColor}44`, fontStyle: "italic" }}>Aucun joueur sélectionné</div>}
            </div>
          </div>

          {/* But contre + Punition row */}
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button
              style={{ ...s.btn("#dc2626"), flex: 2, padding: "12px 10px", fontSize: 13, background: "linear-gradient(135deg, #dc2626, #991b1b)", boxShadow: "0 3px 12px #dc262633" }}
              onClick={recordGoalAgainst}
            >
              🚨 But contre {onIce.length > 0 ? `(−1 × ${onIce.length})` : ""}
            </button>
            <button
              style={{ ...s.btn("#f97316"), flex: 1, padding: "12px 10px", fontSize: 13 }}
              onClick={() => setPenaltyPlayer("choose")}
            >
              📋 Punition
            </button>
          </div>

          {/* Penalty chooser overlay */}
          {penaltyPlayer && (
            <div style={{ background: `${tc.primaryColor}ee`, borderRadius: 14, padding: 14, border: "1px solid #f9731655", marginBottom: 12, animation: "slideUp 0.2s ease" }}>
              {penaltyPlayer === "choose" ? (
                <>
                  <div style={{ fontSize: 11, color: "#fb923c", fontWeight: 800, marginBottom: 10, textTransform: "uppercase", letterSpacing: "1.5px" }}>Quel joueur?</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                    {sortedPlayers.map((p) => (
                      <button key={p.id} style={s.actBtn("#f97316")} onClick={() => setPenaltyPlayer(p.id)}>
                        <div style={{ fontWeight: 900, fontSize: 18, fontStyle: "italic", color: "#fdba74" }}>{p.number}</div>
                      </button>
                    ))}
                  </div>
                  <button style={{ ...s.btnSm(), marginTop: 8, width: "100%", textAlign: "center" }} onClick={() => setPenaltyPlayer(null)}>Annuler</button>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 11, color: "#fb923c", fontWeight: 800, marginBottom: 10, textTransform: "uppercase", letterSpacing: "1.5px" }}>
                    #{selectedTeam?.players.find((p) => p.id === penaltyPlayer)?.number} — Durée
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginBottom: 10 }}>
                    <button
                      onClick={() => setPenaltyMinutes((m) => Math.max(1, m - 1))}
                      style={{
                        width: 48, height: 48, borderRadius: 12, border: "1px solid #f9731655",
                        background: "#f9731622", color: "#fb923c", fontSize: 24, fontWeight: 900,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: font,
                      }}
                    >−</button>
                    <div style={{ textAlign: "center", minWidth: 60 }}>
                      <div style={{ fontSize: 36, fontWeight: 900, fontStyle: "italic", color: "#fb923c" }}>{penaltyMinutes}</div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: "#fb923c88", textTransform: "uppercase", letterSpacing: "1px" }}>min</div>
                    </div>
                    <button
                      onClick={() => setPenaltyMinutes((m) => m + 1)}
                      style={{
                        width: 48, height: 48, borderRadius: 12, border: "1px solid #f9731655",
                        background: "#f9731622", color: "#fb923c", fontSize: 24, fontWeight: 900,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: font,
                      }}
                    >+</button>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button style={{ ...s.btn("#f97316"), flex: 1, padding: "10px 0", fontSize: 13, fontStyle: "normal" }} onClick={() => { recordPenalty(penaltyPlayer, penaltyMinutes); setPenaltyMinutes(1); }}>Confirmer</button>
                    <button style={{ ...s.btnSm(), padding: "10px 16px" }} onClick={() => { setPenaltyPlayer(null); setPenaltyMinutes(1); }}>Annuler</button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Journal toggle */}
          <button
            style={{ background: "none", border: "none", color: `${accent}88`, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "1.5px", cursor: "pointer", fontFamily: font, padding: "8px 0", width: "100%", textAlign: "left" }}
            onClick={() => setShowLog(!showLog)}
          >
            {showLog ? "▾" : "▸"} Journal ({eventLog.length})
          </button>
          {showLog && (
            <div style={{ ...s.sec, marginTop: 4 }}>
              {eventLog.length === 0 && <div style={{ color: `${tc.secondaryColor}44`, padding: 16, textAlign: "center", fontSize: 12 }}>Aucun événement</div>}
              {eventLog.map((e, i) => (
                <div key={i} style={{ ...s.evtItem, padding: "6px 0" }}>
                  <div style={s.evtDot(e.type === "goal_for" ? "#4ade80" : e.type === "goal_against" ? "#f87171" : e.type === "assist" ? "#38bdf8" : "#fb923c")} />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>
                      {e.type === "goal_for" && `🥅 #${e.playerNum} ${e.player}`}
                      {e.type === "goal_against" && "🚨 But contre"}
                      {e.type === "assist" && `🏒 #${e.playerNum} ${e.player}`}
                      {e.type === "penalty" && `📋 ${e.minutes}m — #${e.playerNum} ${e.player}`}
                    </span>
                    <span style={{ fontSize: 10, color: `${accent}44`, marginLeft: 8 }}>{e.time}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    );
  };

  // ===== STATS =====
  const StatsView = () => (
    <>
      <div style={s.hdr}>
        <button style={s.back} onClick={() => setView(VIEWS.ROSTER)}>{Icons.back}</button>
        <span style={s.hdrTitle}>Statistiques</span>
      </div>
      <div style={s.body}>
        <div style={s.secTitle}>{selectedTeam?.name} · Dernier match</div>
        {Object.keys(matchStats).length === 0 ? (
          <div style={{ color: `${tc.secondaryColor}66`, padding: 40, textAlign: "center", fontWeight: 700 }}>Joue un match pour voir les stats</div>
        ) : (
          <div style={{ overflowX: "auto", borderRadius: 14, border: `1px solid ${tc.secondaryColor}18` }}>
            <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "0 3px" }}>
              <thead>
                <tr style={{ background: tc.primaryColor }}>
                  <th style={{ ...s.thCell, textAlign: "left", paddingLeft: 14 }}>#</th>
                  <th style={{ ...s.thCell, textAlign: "left" }}>Joueur</th>
                  <th style={s.thCell}>B</th>
                  <th style={s.thCell}>A</th>
                  <th style={s.thCell}>PTS</th>
                  <th style={s.thCell}>+/−</th>
                  <th style={s.thCell}>PIM</th>
                </tr>
              </thead>
              <tbody>
                {selectedTeam?.players.map((p) => ({ ...p, ...(matchStats[p.id] || { goals: 0, assists: 0, plusMinus: 0, pim: 0 }) }))
                  .sort((a, b) => (b.goals + b.assists) - (a.goals + a.assists))
                  .map((p, i) => (
                    <tr key={p.id} style={{ background: i % 2 === 0 ? `${tc.secondaryColor}0a` : "transparent" }}>
                      <td style={{ ...s.tdCell, textAlign: "left", paddingLeft: 14 }}>
                        <span style={{ background: tc.secondaryColor, color: "#fff", borderRadius: 20, padding: "2px 10px", fontSize: 13, fontWeight: 900, fontStyle: "italic" }}>{p.number}</span>
                      </td>
                      <td style={{ ...s.tdCell, textAlign: "left", fontWeight: 800, fontSize: 14 }}>{p.name}</td>
                      <td style={s.tdCell}>{p.goals}</td>
                      <td style={s.tdCell}>{p.assists}</td>
                      <td style={{ ...s.tdCell, color: tc.accentColor || "#7ecfd6", fontWeight: 900, fontSize: 18 }}>{p.goals + p.assists}</td>
                      <td style={{ ...s.tdCell, color: p.plusMinus > 0 ? "#4ade80" : p.plusMinus < 0 ? "#f87171" : "inherit", fontWeight: 800 }}>
                        {p.plusMinus > 0 ? "+" : ""}{p.plusMinus}
                      </td>
                      <td style={{ ...s.tdCell, color: p.pim > 0 ? "#fb923c" : "inherit" }}>{p.pim}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );

  // ===== SCHEDULE =====
  const ScheduleView = () => {
    const accent = tc.accentColor || "#7ecfd6";
    const now = new Date();
    const formatDate = (d) => d.toLocaleDateString("fr-CA", { weekday: "short", day: "numeric", month: "short" });
    const formatTime = (d) => d.toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" });
    const isPast = (d) => d < now;

    // Séparer matchs passés et à venir
    const upcoming = scheduleEvents.filter((e) => !isPast(e.start));
    const past = scheduleEvents.filter((e) => isPast(e.start)).reverse();

    return (
      <>
        <div style={s.hdr}>
          <button style={s.back} onClick={() => setView(VIEWS.ROSTER)}>{Icons.back}</button>
          {selectedTeam?.id === "cyclones" && <TeamLogo size={30} />}
          <span style={s.hdrTitle}>Horaire</span>
        </div>
        <div style={s.body}>
          {/* Webcal URL */}
          <div style={{ marginBottom: 16 }}>
            <label style={s.label}>Lien webcal / iCal</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                style={{ ...s.input, fontSize: 13, padding: "10px 12px" }}
                placeholder="webcal://admin.nbhpa.com/..."
                value={calendarUrl}
                onChange={(e) => setCalendarUrl(e.target.value)}
              />
              <button
                style={{ ...s.btnSm(`${tc.secondaryColor}`), whiteSpace: "nowrap", padding: "10px 14px" }}
                onClick={loadSchedule}
              >
                {scheduleLoading ? "..." : "Sync"}
              </button>
            </div>
            {scheduleError && <div style={{ color: "#f87171", fontSize: 12, marginTop: 6 }}>{scheduleError}</div>}
            <div style={{ fontSize: 10, color: `${accent}44`, marginTop: 6 }}>
              Prototype: données de démo. En Phase 2, le lien webcal sera synchronisé automatiquement.
            </div>
          </div>

          {/* Prochain match highlight */}
          {upcoming.length > 0 && (
            <div style={{ background: `linear-gradient(135deg, ${tc.secondaryColor}33, ${tc.primaryColor})`, borderRadius: 16, padding: 18, marginBottom: 20, border: `1px solid ${tc.secondaryColor}44`, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: -20, right: -20, width: 100, height: 100, background: `radial-gradient(circle, ${accent}15 0%, transparent 70%)`, pointerEvents: "none" }} />
              <div style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "2px", color: accent, marginBottom: 10 }}>Prochain match</div>
              <div style={{ fontSize: 20, fontWeight: 900, fontStyle: "italic", marginBottom: 6 }}>{upcoming[0].summary}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 16 }}>📅</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: accent }}>{formatDate(upcoming[0].start)}</span>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{formatTime(upcoming[0].start)}</span>
              </div>
              {upcoming[0].location && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 16 }}>📍</span>
                  <span style={{ fontSize: 13, color: `${accent}bb` }}>{upcoming[0].location}</span>
                </div>
              )}
            </div>
          )}

          {/* Liste des matchs à venir */}
          {upcoming.length > 1 && (
            <div style={s.sec}>
              <div style={s.secTitle}>À venir</div>
              {upcoming.slice(1).map((e, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: `1px solid ${tc.secondaryColor}12`, animation: "slideUp 0.3s ease" }}>
                  <div style={{ minWidth: 50, textAlign: "center" }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: accent, textTransform: "uppercase" }}>
                      {e.start.toLocaleDateString("fr-CA", { weekday: "short" })}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 900, fontStyle: "italic", lineHeight: 1 }}>
                      {e.start.getDate()}
                    </div>
                    <div style={{ fontSize: 10, color: `${accent}88`, textTransform: "uppercase" }}>
                      {e.start.toLocaleDateString("fr-CA", { month: "short" })}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{e.summary}</div>
                    <div style={{ fontSize: 12, color: `${accent}88`, marginTop: 2 }}>
                      {formatTime(e.start)}{e.location ? ` · ${e.location}` : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Matchs passés */}
          {past.length > 0 && (
            <div style={s.sec}>
              <div style={s.secTitle}>Matchs passés</div>
              {past.map((e, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: `1px solid ${tc.secondaryColor}08`, opacity: 0.5 }}>
                  <div style={{ minWidth: 50, textAlign: "center" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: `${accent}66` }}>
                      {formatDate(e.start)}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: `#e0f0f3aa` }}>{e.summary}</div>
                    <div style={{ fontSize: 11, color: `${accent}44` }}>{formatTime(e.start)}{e.location ? ` · ${e.location}` : ""}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {scheduleEvents.length === 0 && !scheduleLoading && (
            <div style={{ color: `${tc.secondaryColor}66`, padding: 40, textAlign: "center", fontWeight: 700 }}>
              Appuie sur "Sync" pour charger l'horaire
            </div>
          )}
        </div>
      </>
    );
  };

  return (
    <div style={s.app}>
      {fontLink}
      {view === VIEWS.TEAMS && <TeamsView />}
      {view === VIEWS.ADD_TEAM && <AddTeamView />}
      {view === VIEWS.ROSTER && <RosterView />}
      {view === VIEWS.ADD_PLAYER && <PlayerFormView isEdit={false} />}
      {view === VIEWS.EDIT_PLAYER && <PlayerFormView isEdit={true} />}
      {view === VIEWS.MATCH && <MatchView />}
      {view === VIEWS.STATS && <StatsView />}
      {view === VIEWS.SCHEDULE && <ScheduleView />}
    </div>
  );
}
