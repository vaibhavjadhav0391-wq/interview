import React from "react";
import { getGradeInfo } from "../../utils/gradingSystem";

export default function ProgressDashboard({
  onNavigateTab,
  onOpenReport = null,
  history = [],
  userStats = null,
}) {
  const safeHistory = Array.isArray(history) ? history : [];

  const getScore100 = (s) => {
    const fs100 = Number(s?.final_score_100 ?? s?.overall_score_100 ?? 0) || 0;
    const fs = Number(s?.final_score ?? 0) || 0;
    if (fs100 > 0) return Math.min(100, Math.round(fs100));
    if (fs > 10) return Math.min(100, Math.round(fs));
    if (fs > 0) return Math.min(100, Math.round(fs * 10));
    if (Array.isArray(s?.feedbacks) && s.feedbacks.length > 0) {
      const vals = s.feedbacks
        .map((f) => Number(f?.score))
        .filter((v) => Number.isFinite(v) && v >= 0);
      if (vals.length > 0) {
        return Math.min(100, Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10));
      }
    }
    return 0;
  };

  const cleanRole = (r) => {
    const raw = String(r || "").trim();
    if (!raw || ["candidate", "student", "user"].includes(raw.toLowerCase())) {
      return "AI Mock Interview";
    }
    return raw;
  };

  // Completed mock interviews sorted oldest -> newest for trend & numbering
  const completed = safeHistory
    .filter((s) => {
      if (!s || s.active) return false;
      const st = String(s.status || "").toLowerCase();
      const rs = String(s.report_status || "").toLowerCase();
      const score = getScore100(s);
      return (
        score > 0 ||
        st === "completed" ||
        rs === "evaluated" ||
        rs === "partial" ||
        (Array.isArray(s.feedbacks) && s.feedbacks.length > 0)
      );
    })
    .slice()
    .reverse();

  const totalMocks = Math.max(Number(userStats?.interviews?.total ?? 0) || 0, completed.length);
  const scoredMocks = completed.filter((s) => getScore100(s) > 0);
  const bestScore = scoredMocks.length > 0 ? Math.max(...scoredMocks.map(getScore100)) : 0;
  const avgScore100 = scoredMocks.length > 0
    ? Math.round(scoredMocks.reduce((sum, s) => sum + getScore100(s), 0) / scoredMocks.length)
    : 0;
  const avgScore10 = (avgScore100 / 10).toFixed(1);

  const rawAts = userStats?.resume?.latest_score ?? userStats?.resume?.avg_score ?? null;
  const atsScore = (userStats?.resume?.has_data && rawAts !== null && Number(rawAts) > 0)
    ? Math.round(Number(rawAts))
    : null;
  const codingAccuracy = userStats?.coding?.has_data ? Math.round(Number(userStats.coding.accuracy ?? 0)) : 0;
  const codingAttempts = userStats?.coding?.has_data ? Number(userStats.coding.total ?? 0) : 0;

  // Group real performance by interview role/topic
  const roleMap = {};
  completed.forEach((s) => {
    const r = cleanRole(s.role);
    if (!roleMap[r]) roleMap[r] = { role: r, count: 0, scoredCount: 0, totalScore: 0 };
    roleMap[r].count += 1;
    const sc = getScore100(s);
    if (sc > 0) {
      roleMap[r].scoredCount += 1;
      roleMap[r].totalScore += sc;
    }
  });
  const roleBreakdown = Object.values(roleMap)
    .map((item) => ({
      ...item,
      avg: item.scoredCount > 0 ? Math.round(item.totalScore / item.scoredCount) : 0,
    }))
    .sort((a, b) => b.avg - a.avg || b.count - a.count);

  const barColor = (sc) => {
    if (sc >= 75) return "#059669";
    if (sc >= 50) return "#7c3aed";
    if (sc >= 30) return "#d97706";
    return "#dc2626";
  };

  return (
    <div id="page-analytics" className="page active" role="tabpanel">
      <div style={{ maxWidth: "1180px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px", paddingBottom: "32px" }}>

        {/* TOP HEADER */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
              Performance Analytics
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", marginTop: "4px" }}>
              Live summary from your real mock interviews, resume scans, and coding practice.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab("ava")}
              style={{ padding: "9px 16px", borderRadius: "10px", background: "linear-gradient(135deg, #6d28d9, #7c3aed)", color: "#fff", border: "none", fontWeight: 800, fontSize: "12.5px", cursor: "pointer" }}
            >
              + Take Mock Interview
            </button>
          </div>
        </div>

        {/* 4 REAL KPI CARDS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "20px", boxShadow: "0 2px 10px rgba(15,23,42,0.03)" }}>
            <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Mock Interviews</div>
            <div style={{ fontSize: "30px", fontWeight: 900, color: "#6d28d9", marginTop: "6px" }}>{totalMocks}</div>
            <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>Completed sessions</div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "20px", boxShadow: "0 2px 10px rgba(15,23,42,0.03)" }}>
            <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Average Score</div>
            <div style={{ fontSize: "30px", fontWeight: 900, color: "#0f172a", marginTop: "6px" }}>{avgScore10} <span style={{ fontSize: "14px", color: "#64748b", fontWeight: 700 }}>/ 10</span></div>
            <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{avgScore100}% across scored mocks</div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "20px", boxShadow: "0 2px 10px rgba(15,23,42,0.03)" }}>
            <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Best Score</div>
            <div style={{ fontSize: "30px", fontWeight: 900, color: "#059669", marginTop: "6px" }}>{bestScore}<span style={{ fontSize: "14px", color: "#64748b", fontWeight: 700 }}>/100</span></div>
            <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>Highest mock result</div>
          </div>

          <div
            onClick={() => onNavigateTab && onNavigateTab("resume")}
            role="button"
            tabIndex={0}
            style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "20px", boxShadow: "0 2px 10px rgba(15,23,42,0.03)", cursor: "pointer" }}
          >
            <div style={{ fontSize: "11px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Resume ATS Score</div>
            <div style={{ fontSize: "30px", fontWeight: 900, color: "#d97706", marginTop: "6px" }}>{atsScore !== null ? `${atsScore}%` : "—"}</div>
            <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{atsScore !== null ? "Latest resume scan" : "Upload resume →"}</div>
          </div>
        </div>

        {/* SCORE TREND + ROLE BREAKDOWN */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
          {/* SCORE PROGRESSION */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "22px" }}>
            <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>Score Trend</div>
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "18px" }}>Click any bar to open that mock&apos;s report &amp; answers</div>

            {completed.length === 0 ? (
              <div style={{ padding: "36px 12px", textAlign: "center", fontSize: "13px", color: "#64748b" }}>
                No mock interviews yet. Start your first mock to track progress here.
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "flex-end", gap: "12px", height: "180px", padding: "8px 4px 0", overflowX: "auto" }}>
                {completed.map((s, idx) => {
                  const sc = getScore100(s);
                  const h = Math.max(10, Math.round((sc / 100) * 140));
                  return (
                    <button
                      key={s.session_id || idx}
                      type="button"
                      onClick={() => onOpenReport && s.session_id && onOpenReport(s.session_id)}
                      style={{ flex: "1 0 46px", background: "none", border: "none", cursor: onOpenReport ? "pointer" : "default", display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", padding: 0 }}
                      title={`Mock ${idx + 1} · ${cleanRole(s.role)} · ${sc}/100`}
                    >
                      <span style={{ fontSize: "11px", fontWeight: 800, color: "#334155" }}>{sc}%</span>
                      <div style={{ width: "100%", maxWidth: "44px", height: `${h}px`, borderRadius: "8px 8px 4px 4px", background: barColor(sc), transition: "height 0.3s ease" }} />
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>M{idx + 1}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ROLE / TOPIC BREAKDOWN */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "22px" }}>
            <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>Performance by Role</div>
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "18px" }}>Average score across the topics you practiced</div>

            {roleBreakdown.length === 0 ? (
              <div style={{ padding: "36px 12px", textAlign: "center", fontSize: "13px", color: "#64748b" }}>
                Complete an interview to see your role breakdown.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {roleBreakdown.map((item) => (
                  <div key={item.role}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                      <span style={{ fontWeight: 700, color: "#0f172a" }}>
                        {item.role} <span style={{ color: "#94a3b8", fontWeight: 600, fontSize: "11.5px" }}>({item.count} mock{item.count > 1 ? "s" : ""})</span>
                      </span>
                      <span style={{ fontWeight: 800, color: barColor(item.avg) }}>{item.avg}/100</span>
                    </div>
                    <div style={{ width: "100%", height: "8px", background: "#f1f5f9", borderRadius: "999px", overflow: "hidden" }}>
                      <div style={{ width: `${item.avg}%`, height: "100%", background: barColor(item.avg), borderRadius: "999px" }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: "20px", paddingTop: "14px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12.5px" }}>
              <span style={{ color: "#475569", fontWeight: 600 }}>Coding Practice: <strong>{codingAttempts}</strong> submission{codingAttempts === 1 ? "" : "s"} ({codingAccuracy}% accuracy)</span>
              <button
                type="button"
                onClick={() => onNavigateTab && onNavigateTab("coding")}
                style={{ background: "none", border: "none", color: "#6d28d9", fontWeight: 800, cursor: "pointer", fontSize: "12px" }}
              >
                Open Coding →
              </button>
            </div>
          </div>
        </div>

        {/* MOCK HISTORY TABLE */}
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "22px" }}>
          <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", marginBottom: "14px" }}>
            All Mock Interviews ({completed.length})
          </div>
          {completed.length === 0 ? (
            <div style={{ padding: "24px", textAlign: "center", fontSize: "13px", color: "#64748b" }}>
              No completed interviews recorded yet.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#64748b", fontSize: "11px", textTransform: "uppercase", borderBottom: "1px solid #e2e8f0" }}>
                    <th style={{ padding: "10px 8px" }}>Mock</th>
                    <th style={{ padding: "10px 8px" }}>Role / Topic</th>
                    <th style={{ padding: "10px 8px" }}>Date</th>
                    <th style={{ padding: "10px 8px" }}>Score</th>
                    <th style={{ padding: "10px 8px" }}>Grade</th>
                    <th style={{ padding: "10px 8px", textAlign: "right" }}>Report</th>
                  </tr>
                </thead>
                <tbody>
                  {completed.slice().reverse().map((s, revIdx) => {
                    const mockNum = completed.length - revIdx;
                    const sc = getScore100(s);
                    const g = getGradeInfo(sc);
                    return (
                      <tr key={s.session_id || revIdx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 8px", fontWeight: 800, color: "#6d28d9" }}>Mock {mockNum}</td>
                        <td style={{ padding: "12px 8px", fontWeight: 700, color: "#0f172a" }}>{cleanRole(s.role)}</td>
                        <td style={{ padding: "12px 8px", color: "#64748b" }}>{s.created_at ? String(s.created_at).split("T")[0] : "Recent"}</td>
                        <td style={{ padding: "12px 8px", fontWeight: 800, color: "#0f172a" }}>{sc}/100</td>
                        <td style={{ padding: "12px 8px" }}>
                          <span style={{ padding: "3px 9px", borderRadius: "999px", fontSize: "11px", fontWeight: 800, background: g.bgColor, color: g.color }}>
                            {g.grade}
                          </span>
                        </td>
                        <td style={{ padding: "12px 8px", textAlign: "right" }}>
                          {onOpenReport && s.session_id && (
                            <button
                              type="button"
                              onClick={() => onOpenReport(s.session_id)}
                              style={{ padding: "6px 12px", borderRadius: "8px", background: "#f5f3ff", border: "1px solid #ddd6fe", color: "#6d28d9", fontWeight: 700, fontSize: "12px", cursor: "pointer" }}
                            >
                              View Report →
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
        </div>
      </div>
    </div>
  );
}
