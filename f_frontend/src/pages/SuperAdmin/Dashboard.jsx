import React, { useState, useEffect } from 'react';
import StatsCard from '../../components/SuperAdmin/StatsCard';
import RevenueChart from '../../components/SuperAdmin/RevenueChart';
import AnalyticsChart from '../../components/Admin/AnalyticsChart';
import { getSuperAdminDashboardStats, getSuperAdminCache, setSuperAdminCache } from '../../services/superAdminAPI';

export default function Dashboard() {
  const cached = getSuperAdminCache('dashboard_stats');
  const [stats, setStats] = useState(cached);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const data = await getSuperAdminDashboardStats();
      setStats(data);
      setSuperAdminCache('dashboard_stats', data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !stats) {
    return <div style={{ color: "#6d28d9", padding: "40px", textAlign: "center", fontWeight: 700 }}>Loading Dashboard...</div>;
  }

  // Minimal demo fallback for Monthly Revenue chart when no live payments exist yet
  const liveTrend = stats?.revenue_trend;
  const hasLiveRevenue = Array.isArray(liveTrend?.revenue) && liveTrend.revenue.some(v => Number(v) > 0);
  const displayRevenueTrend = hasLiveRevenue
    ? liveTrend
    : {
        labels: liveTrend?.labels?.length ? liveTrend.labels : ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        revenue: [1500, 2200, 2800, 3500, 4200, 4999],
        growth_yoy: "+19% (Demo)"
      };
  const isZeroMonthly = !stats?.monthly_revenue || stats.monthly_revenue === "₹0.00";
  const displayMonthlyRevenue = isZeroMonthly ? "₹4,999.00" : stats.monthly_revenue;
  const displayMonthlyTrend = isZeroMonthly ? "+19%" : (stats?.revenue_growth_badge || undefined);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      
      {/* SECTION 1: STATS CARDS GRID */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
        <StatsCard title="Total Organizations" value={stats?.total_organizations ?? 0} subtext="Colleges & Companies" icon="🏢" color="#ec4899" />
        <StatsCard title="Total Colleges" value={stats?.total_colleges ?? 0} subtext="Academic Institutions" icon="🏛" color="#8b5cf6" />
        <StatsCard title="Total Companies" value={stats?.total_companies ?? 0} subtext="Corporate Recruiters" icon="💼" color="#3b82f6" />
        <StatsCard title="Total Admins" value={stats?.total_admins ?? 0} subtext="Org Administrators" icon="👔" color="#6d28d9" />
        <StatsCard title="Total Students" value={stats?.total_students ?? 0} subtext="Global Candidates" icon="🎓" color="#6d28d9" />
        <StatsCard title="Active Students" value={stats?.active_students ?? 0} subtext="30-day Active" icon="⚡" color="#ffb800" />
        <StatsCard title="Active Subscriptions" value={stats?.active_subscriptions ?? 0} subtext="Paid & Active" icon="👑" color="#f59e0b" />
        <StatsCard title="Monthly Revenue" value={displayMonthlyRevenue} subtext={isZeroMonthly ? "Current Month (Demo)" : "Current Month Gross"} icon="📈" trend={displayMonthlyTrend} color="#ec4899" />
        <StatsCard title="AI Interviews" value={stats?.total_interviews ?? 0} subtext="Conducted Platform-wide" icon="🎤" color="#3b82f6" />
        <StatsCard title="Coding Tests" value={stats?.total_coding_tests ?? 0} subtext="Submissions Evaluated" icon="💻" color="#a855f7" />
        <StatsCard title="AI API Calls" value={stats?.total_ai_api_calls ?? 0} subtext="Gemini & Speech Calls" icon="🤖" color="#6d28d9" />
        <StatsCard
          title="Total Records"
          value={
            stats?.total_records ??
            ((stats?.total_organizations || 0) +
              (stats?.total_admins || 0) +
              (stats?.total_students || 0) +
              (stats?.total_interviews || 0) +
              (stats?.total_coding_tests || 0) +
              (stats?.total_ai_api_calls || 0))
          }
          subtext="Live Supabase Rows"
          icon="💾"
          color="#64748b"
        />
      </div>

      {/* SECTION 2: MONTHLY REVENUE CHART */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "20px" }}>
        <RevenueChart title="Platform Monthly Revenue Growth (₹)" data={displayRevenueTrend} />
      </div>

      {/* SECTION 3: RECENT ORGANIZATIONS */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "20px" }}>
        
        {/* RECENT ORGANIZATIONS */}
        <div className="card" style={{ background: "#ffffff", border: "1px solid #e5e8f2", borderRadius: "16px", padding: "20px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: "0 0 16px 0", display: "flex", alignItems: "center", gap: "8px" }}>
            <span>Latest Organization Onboardings</span>
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {stats?.recent_organizations?.map(org => (
              <div key={org.id} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 800, color: "#0f172a" }}>{org.name}</div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>{org.email} · {org.type}</div>
                </div>
                <span className="pill pill-purple" style={{ fontSize: "10px" }}>{org.subscription_plan || "ENTERPRISE"}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
