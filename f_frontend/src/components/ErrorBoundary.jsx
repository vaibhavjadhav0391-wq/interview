import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    try {
      sessionStorage.removeItem('active_tab');
      localStorage.removeItem('nextround_avatab_session');
      sessionStorage.removeItem('nextround_avatab_session');
    } catch (_) {}
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.href = '/dashboard';
    }
  };

  render() {
    if (this.state.hasError) {
      const msg = this.state.error?.message || String(this.state.error || 'Unexpected UI error');
      const stack = (this.state.error?.stack || '').split('\n').slice(0, 4).join('\n');
      return (
        <div style={{
          maxWidth: '580px',
          margin: '60px auto',
          padding: '28px',
          background: '#ffffff',
          border: '1px solid #fecaca',
          borderRadius: '18px',
          boxShadow: '0 10px 30px rgba(15,23,42,0.08)',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          color: '#0f172a',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#b91c1c', marginBottom: '8px' }}>
            Something went wrong loading this view
          </div>
          <div style={{
            fontSize: '12.5px',
            color: '#475569',
            background: '#fef2f2',
            border: '1px solid #fee2e2',
            borderRadius: '10px',
            padding: '10px 14px',
            marginBottom: '18px',
            wordBreak: 'break-word',
            textAlign: 'left',
            fontFamily: 'monospace'
          }}>
            {msg}
            {stack && <div style={{ marginTop: '6px', fontSize: '10.5px', opacity: 0.75, whiteSpace: 'pre-wrap' }}>{stack}</div>}
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={this.handleReset}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #6d28d9, #7c3aed)',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Back to Dashboard
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                background: '#f1f5f9',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
