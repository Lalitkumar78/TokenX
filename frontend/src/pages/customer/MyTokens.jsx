import { useEffect, useState, useCallback } from 'react';
import { tokenApi } from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import StatusBadge from '../../components/StatusBadge';

const MyTokens = () => {
  const { joinCounter, leaveCounter, socket } = useSocket();
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTokens = useCallback(async () => {
    const { data } = await tokenApi.mine();
    setTokens(data.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTokens();
  }, [loadTokens]);

  // Join every active token's counter room so we get live updates, and refresh on change
  useEffect(() => {
    const activeCounters = tokens.filter((t) => ['waiting', 'called'].includes(t.status)).map((t) => t.counter?._id);
    activeCounters.forEach((id) => id && joinCounter(id));

    if (!socket) return;
    const handler = () => loadTokens();
    socket.on('queue:updated', handler);
    socket.on('queue:token_called', handler);

    return () => {
      activeCounters.forEach((id) => id && leaveCounter(id));
      socket.off('queue:updated', handler);
      socket.off('queue:token_called', handler);
    };
  }, [tokens.length, socket]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCancel = async (id) => {
    await tokenApi.cancel(id);
    loadTokens();
  };

  const handleReschedule = async (id) => {
    await tokenApi.reschedule(id);
    loadTokens();
  };

  if (loading) return <div className="page">Loading your tokens...</div>;

  return (
    <div className="page">
      <h1>My tokens</h1>
      <p className="page__subtitle">Track where you stand in line, live.</p>

      {tokens.length === 0 && <p>You haven't booked any tokens yet.</p>}

      <div className="token-list">
        {tokens.map((t) => (
          <div key={t._id} className="token-row">
            <div className="token-row__code">{t.displayCode}</div>
            <div className="token-row__details">
              <div className="token-row__service">{t.serviceType}</div>
              <div className="token-row__branch">{t.branch?.name}</div>
            </div>
            <div className="token-row__wait">
              {t.status === 'waiting' && (
                <span>Est. wait: {t.estimatedWaitMinutes ?? '—'} min</span>
              )}
            </div>
            <StatusBadge status={t.status} />
            <div className="token-row__actions">
              {['waiting', 'called'].includes(t.status) && (
                <>
                  <button className="btn btn--ghost btn--sm" onClick={() => handleReschedule(t._id)}>
                    Reschedule
                  </button>
                  <button className="btn btn--danger btn--sm" onClick={() => handleCancel(t._id)}>
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MyTokens;
