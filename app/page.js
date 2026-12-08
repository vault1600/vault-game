'use client';

import { useEffect, useState } from 'react';

export default function VaultHomePage() {
  const [guess, setGuess] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let id = localStorage.getItem('vault_session_id');
    if (!id) {
      id = 'sess_' + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
      localStorage.setItem('vault_session_id', id);
    }
    setSessionId(id);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!guess.trim() || loading || cooldown > 0) return;

    setLoading(true);
    setStatusMessage('');

    try {
      const res = await fetch('/api/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guess: guess.trim(), sessionId }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data?.remainingSeconds) {
          setCooldown(Number(data.remainingSeconds));
        }
        setStatusMessage(data?.error || 'حدث خطأ، حاول مرة أخرى');
        return;
      }

      setStatusMessage(data.message || '');
      if (data.correct) {
        setIsUnlocked(true);
      } else if (data.cooldownSeconds) {
        setCooldown(Number(data.cooldownSeconds));
      }
      setGuess('');
    } catch {
      setStatusMessage('تعذر الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'radial-gradient(circle at top, #18181b 0%, #09090b 70%)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#111114',
          border: isUnlocked ? '1px solid #eab308' : '1px solid #27272a',
          borderRadius: '18px',
          padding: '28px 22px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '5px 12px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600,
            backgroundColor: isUnlocked ? 'rgba(234, 179, 8, 0.15)' : 'rgba(250, 250, 250, 0.06)',
            color: isUnlocked ? '#facc15' : '#d4d4d8',
            marginBottom: '14px',
          }}
        >
          {isUnlocked ? 'تم فتح الخزنة' : 'تحدي الخزنة'}
        </div>

        <h1 style={{ margin: '0 0 8px', fontSize: '28px', color: '#facc15' }}>
          THE VAULT
        </h1>
        <p style={{ margin: '0 0 22px', fontSize: '14px', color: '#a1a1aa', lineHeight: 1.6 }}>
          أدخل الرقم السري لفتح الخزنة. لكل محاولة فترة انتظار قبل التجربة التالية.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            type="text"
            inputMode="numeric"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="اكتب الرقم السري هنا..."
            disabled={loading || cooldown > 0 || isUnlocked}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '13px 14px',
              borderRadius: '12px',
              border: '1px solid #3f3f46',
              backgroundColor: '#09090b',
              color: '#fafafa',
              fontSize: '16px',
              textAlign: 'center',
              letterSpacing: '2px',
              outline: 'none',
            }}
          />

          <button
            type="submit"
            disabled={loading || cooldown > 0 || isUnlocked || !guess.trim()}
            style={{
              width: '100%',
              padding: '13px 16px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: cooldown > 0 || isUnlocked ? '#27272a' : '#eab308',
              color: cooldown > 0 || isUnlocked ? '#a1a1aa' : '#09090b',
              fontSize: '15px',
              fontWeight: 700,
              cursor: loading || cooldown > 0 || isUnlocked ? 'not-allowed' : 'pointer',
            }}
          >
            {isUnlocked
              ? 'الخزنة مفتوحة'
              : cooldown > 0
              ? `انتظر ${cooldown} ثانية`
              : loading
              ? 'جاري التحقق...'
              : 'جرب فتح الخزنة'}
          </button>
        </form>

        {statusMessage && (
          <p
            style={{
              marginTop: '16px',
              marginBottom: 0,
              padding: '11px 12px',
              borderRadius: '10px',
              fontSize: '14px',
              backgroundColor: isUnlocked ? 'rgba(234, 179, 8, 0.14)' : 'rgba(255, 255, 255, 0.05)',
              color: isUnlocked ? '#fde047' : '#e4e4e7',
            }}
          >
            {statusMessage}
          </p>
        )}
      </div>
    </main>
  );
}
