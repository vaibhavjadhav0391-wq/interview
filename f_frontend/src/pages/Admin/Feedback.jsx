import React, { useState, useEffect } from 'react';
import { adminFetch } from '../../services/adminAPI';

export default function AdminFeedback() {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('General Feedback');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [history, setHistory] = useState([]);

  const loadMyFeedback = async () => {
    try {
      const res = await adminFetch('/api/feedback/my');
      if (res.ok) {
        const data = await res.json();
        setHistory(Array.isArray(data) ? data : (data.feedback || []));
      }
    } catch (_) {}
  };

  useEffect(() => {
    loadMyFeedback();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      alert('Please enter both Subject and Feedback message.');
      return;
    }
    setSubmitting(true);
    setStatusMsg('');
    try {
      const res = await adminFetch('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          subject: subject.trim(),
          category,
          rating: Number(rating),
          message: message.trim(),
          submitted_by_role: 'Organization Admin',
        }),
      });
      if (res.ok) {
        setSubject('');
        setMessage('');
        setRating(5);
        setStatusMsg('Feedback sent to Super Admin successfully!');
        loadMyFeedback();
      } else {
        const err = await res.json().catch(() => ({}));
        setStatusMsg(err.error || 'Failed to submit feedback.');
      }
    } catch (err) {
      setStatusMsg('Network error submitting feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '820px' }}>
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 900, color: '#0f172a', margin: 0 }}>
          Platform Feedback
        </h2>
        <p style={{ fontSize: '12.5px', color: '#64748b', marginTop: '4px' }}>
          Share feedback, issues, or feature requests directly with the NextRound Super Admin team.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {statusMsg && (
          <div style={{ padding: '10px 14px', borderRadius: '10px', fontSize: '12.5px', fontWeight: 700, background: statusMsg.includes('successfully') ? '#ecfdf5' : '#fef2f2', color: statusMsg.includes('successfully') ? '#059669' : '#dc2626', border: statusMsg.includes('successfully') ? '1px solid #a7f3d0' : '1px solid #fecaca' }}>
            {statusMsg}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: '13px' }}>
              <option>General Feedback</option>
              <option>AI Interview</option>
              <option>Dashboard</option>
              <option>Bug Report</option>
              <option>Feature Request</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Rating</label>
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))} style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: '13px' }}>
              <option value={5}>5 Stars - Excellent</option>
              <option value={4}>4 Stars - Good</option>
              <option value={3}>3 Stars - Average</option>
              <option value={2}>2 Stars - Poor</option>
              <option value={1}>1 Star - Needs Work</option>
            </select>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Subject *</label>
          <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary of your feedback" style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: '13px' }} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>Message *</label>
          <textarea rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your feedback in detail..." style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={submitting} style={{ padding: '10px 22px', borderRadius: '10px', background: 'linear-gradient(135deg, #6d28d9, #7c3aed)', color: '#fff', border: 'none', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}>
            {submitting ? 'Sending...' : 'Submit Feedback'}
          </button>
        </div>
      </form>

      {history.length > 0 && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', margin: '0 0 12px 0' }}>Your Submitted Feedback ({history.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {history.map((fb, i) => (
              <div key={fb.id || i} style={{ padding: '12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '12.5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#0f172a' }}>
                  <span>{fb.subject || fb.category}</span>
                  <span style={{ color: '#6d28d9' }}>{fb.status || 'New'}</span>
                </div>
                <div style={{ color: '#475569', marginTop: '4px' }}>{fb.message || fb.feedback_text}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
