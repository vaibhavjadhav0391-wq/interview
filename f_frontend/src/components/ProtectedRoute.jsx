import { Navigate } from 'react-router-dom';

/* ─────────────────────────────────────────────────────────────────────────────
   Auth helpers
   All checks are purely client-side (localStorage) — the real security gate
   is on the backend (JWT verification on every API call). These guards prevent
   naive direct-URL access and improve UX; they are NOT a substitute for server
   auth.
───────────────────────────────────────────────────────────────────────────── */

function getStoredUser(key) {
  try {
    if (key) {
      const exact = localStorage.getItem(key);
      return exact ? JSON.parse(exact) : null;
    }
    const raw = localStorage.getItem('user') || localStorage.getItem('admin_user') || localStorage.getItem('superadmin_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function hasValidToken(key = 'access_token') {
  const token = localStorage.getItem(key);
  if (!token) return false;
  if (token.startsWith('sa_') || token.startsWith('superadmin_') || token.startsWith('admin_') || token.startsWith('demo_') || token.includes('session')) {
    return true;
  }
  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      if (payload.exp && Date.now() / 1000 > payload.exp) {
        return false;
      }
      return true;
    }
  } catch {
    // Fallback if token exists in storage
  }
  return true;
}


/* ─────────────────────────────────────────────────────────────────────────────
   ProtectedRoute — any authenticated user (student / candidate)
───────────────────────────────────────────────────────────────────────────── */
export function ProtectedRoute({ children }) {
  const user  = getStoredUser('user');
  const valid = hasValidToken('access_token');

  if (!user || !valid) {
    return <Navigate to="/" replace />;
  }

  // Prevent students from accessing admin routes directly
  const role = user.role || '';
  if (role === 'SUPER_ADMIN') return <Navigate to="/superadmin/dashboard" replace />;
  if (role === 'ADMIN' || role === 'admin' || role === 'Organization Admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}

/* ─────────────────────────────────────────────────────────────────────────────
   AdminRoute — organization admin only
───────────────────────────────────────────────────────────────────────────── */
export function AdminRoute({ children }) {
  const user  = getStoredUser('admin_user') || getStoredUser('user');
  // Accept admin-specific token first, fallback to general access_token for legacy logins
  const valid = hasValidToken('admin_access_token') || (getStoredUser('user') && hasValidToken('access_token'));

  if (!user || !valid) {
    return <Navigate to="/admin/login" replace />;
  }

  // Role gate — only ADMIN / Organization Admin may access
  const role = user.role || '';
  const isAdmin = (
    role === 'ADMIN' ||
    role === 'admin' ||
    role === 'Organization Admin'
  );
  const isSuperAdmin = (
    role === 'SUPER_ADMIN' ||
    user.email === 'interviewportal2026@gmail.com'
  );

  if (isSuperAdmin && !isAdmin) return <Navigate to="/superadmin/dashboard" replace />;
  if (!isAdmin)                 return <Navigate to="/admin/login" replace />;

  return children;
}

/* ─────────────────────────────────────────────────────────────────────────────
   SuperAdminRoute — NextRound super-admin only
───────────────────────────────────────────────────────────────────────────── */
export function SuperAdminRoute({ children }) {
  const user  = getStoredUser('superadmin_user') || getStoredUser('user');
  const valid = hasValidToken('superadmin_access_token') || (getStoredUser('user') && hasValidToken('access_token'));

  if (!user || !valid) {
    return <Navigate to="/superadmin/login" replace />;
  }

  const role = user.role || '';
  const isSuperAdmin = (
    role === 'SUPER_ADMIN' ||
    user.email === 'interviewportal2026@gmail.com'
  );

  if (!isSuperAdmin) {
    // Demote gracefully: redirect to the right place based on their actual role
    const isAdmin = role === 'ADMIN' || role === 'admin' || role === 'Organization Admin';
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/'} replace />;
  }

  return children;
}
