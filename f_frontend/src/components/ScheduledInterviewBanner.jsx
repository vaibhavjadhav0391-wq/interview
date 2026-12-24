import React, { useState, useEffect } from 'react';

export default function ScheduledInterviewBanner({ scheduledInterviews = [], onStartInterview }) {
  const [nowMs, setNowMs] = useState(Date.now());

  const upcoming = (Array.isArray(scheduledInterviews) ? scheduledInterviews : [])
    .filter((iv) => iv && String(iv.status || "").toLowerCase() !== "completed")
    .sort((a, b) => new Date(a.scheduled_at || a.scheduled_date || 0).getTime() - new Date(b.scheduled_at || b.scheduled_date || 0).getTime())[0] || null;

  useEffect(() => {
    if (!upcoming) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [upcoming?.id]);

  if (!upcoming) return null;

  const isoStr = upcoming.scheduled_at || upcoming.scheduled_date;
  const diff = isoStr ? new Date(isoStr).getTime() - nowMs : NaN;
  const live = !Number.isNaN(diff) && diff <= 0;
  let timerText = "Scheduled";
  if (live) {
    timerText = "LIVE NOW";
  } else if (!Number.isNaN(diff)) {
    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    timerText = d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  }

  return (
    <div style={{
      background: live
        ? "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)"
        : "linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)",
      border: live ? "1.5px solid #10b981" : "1.5px solid #a78bfa",
      borderRadius: "16px",
      padding: "16px 20px",
      marginBottom: "18px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: "12px",
      boxShadow: "0 6px 20px rgba(109,40,217,0.08)"
    }}>
      <div>
        <div style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.7px", color: live ? "#047857" : "#6d28d9" }}>
          {live ? "● Scheduled Interview is Live" : "Upcoming Scheduled Interview"}
        </div>
        <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>
          {upcoming.title || "AI Technical Interview"}
        </div>
        <div style={{ fontSize: "12px", color: "#475569", marginTop: "2px" }}>
          {upcoming.category || "Technical"} · {upcoming.difficulty || "Medium"} · {upcoming.scheduled_date}
        </div>
        {upcoming.description && (
          <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "4px", maxWidth: "560px" }}>
            Topics: {upcoming.description}
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <div style={{
          fontFamily: "monospace",
          fontSize: "18px",
          fontWeight: 900,
          padding: "8px 14px",
          borderRadius: "10px",
          background: live ? "#059669" : "#ffffff",
          color: live ? "#ffffff" : "#5b21b6",
          border: live ? "none" : "1px solid #ddd6fe",
          letterSpacing: "1px"
        }}>
          {live ? "LIVE NOW" : `⏱ ${timerText}`}
        </div>
        <button
          type="button"
          disabled={!live}
          onClick={() => {
            if (!live) return;
            if (onStartInterview) onStartInterview(upcoming);
          }}
          style={{
            padding: "10px 18px",
            borderRadius: "10px",
            background: live ? "linear-gradient(135deg, #059669, #10b981)" : "#e2e8f0",
            color: live ? "#ffffff" : "#64748b",
            border: "none",
            fontWeight: 800,
            fontSize: "13px",
            cursor: live ? "pointer" : "not-allowed",
            opacity: live ? 1 : 0.85
          }}
          title={live ? "Start your scheduled interview now" : "You can start once the timer reaches 00:00:00"}
        >
          {live ? "Start Interview →" : "Locked until time"}
        </button>
      </div>
    </div>
  );
}
