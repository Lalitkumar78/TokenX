import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { tokenApi } from '../../api/client';
import NowServingBoard from '../../components/NowServingBoard';
import StatusBadge from '../../components/StatusBadge';

const StaffQueue = () => {
  const { user } = useAuth();
  const { joinCounter, leaveCounter, socket } = useSocket();
  const counterId = user?.counter?._id || user?.counter;
  const [tokens, setTokens] = useState([]);
  const [actionLoading, setActionLoading] = useState(null);

  const load = useCallback(async () => {
    if (!counterId) return;
    const { data } = await tokenApi.todayForCounter(counterId);
    setTokens(data.data);
  }, [counterId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!counterId || !socket) return;
    joinCounter(counterId);
    const handler = () => load();
    socket.on('queue:updated', handler);
    socket.on('queue:token_called', handler);
    return () => {
      leaveCounter(counterId);
      socket.off('queue:updated', handler);
      socket.off('queue:token_called', handler);
    };
  }, [counterId, socket]); // eslint-disable-line react-hooks/exhaustive-deps

  const runAction = async (fn, id) => {
    setActionLoading(id);
    try {
      await fn(id);
      await load();
    } finally {
      setActionLoading(null);
    }
  };

  if (!counterId) {
    return (
      <div className="page">
        <h1>Queue console</h1>
        <p>You aren't assigned to a counter yet. Contact your admin to get assigned.</p>
      </div>
    );
  }

  const waiting = tokens.filter((t) => t.status === 'waiting');
  const currentlyServing = tokens.find((t) => t.status === 'called' || t.status === 'serving');

  return (
    <div className="page">
      <h1>Queue console</h1>
      <p className="page__subtitle">{user.counter?.name || 'Your counter'} — today's queue</p>

      <div className="staff-board-row">
        <NowServingBoard
          counterLabel="Now serving"
          code={currentlyServing?.displayCode || '---'}
          waitingCount={waiting.length}
        />
        <button
          className="btn btn--primary btn--lg"
          disabled={actionLoading === 'call-next' || waiting.length === 0}
          onClick={() => runAction(() => tokenApi.callNext(counterId), 'call-next')}
        >
          {actionLoading === 'call-next' ? 'Calling...' : 'Call next token'}
        </button>
      </div>

      {currentlyServing && (
        <div className="serving-panel">
          <div>
            <strong>{currentlyServing.displayCode}</strong> — {currentlyServing.customer?.name} (
            {currentlyServing.customer?.phone})
          </div>
          <div className="serving-panel__actions">
            {currentlyServing.status === 'called' && (
              <button
                className="btn btn--secondary btn--sm"
                onClick={() => runAction((id) => tokenApi.startServing(id), currentlyServing._id)}
              >
                Start serving
              </button>
            )}
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => runAction((id) => tokenApi.skip(id), currentlyServing._id)}
            >
              Skip
            </button>
            <button
              className="btn btn--success btn--sm"
              onClick={() => runAction((id) => tokenApi.complete(id), currentlyServing._id)}
            >
              Mark completed
            </button>
          </div>
        </div>
      )}

      <h2>Waiting ({waiting.length})</h2>
      <div className="token-list">
        {waiting.map((t) => (
          <div key={t._id} className="token-row">
            <div className="token-row__code">{t.displayCode}</div>
            <div className="token-row__details">
              <div className="token-row__service">{t.customer?.name}</div>
              <div className="token-row__branch">{t.customer?.phone}</div>
            </div>
            {t.priority !== 'normal' && <span className="badge badge--priority">{t.priority.replace('_', ' ')}</span>}
            <StatusBadge status={t.status} />
          </div>
        ))}
        {waiting.length === 0 && <p>No one else waiting right now.</p>}
      </div>
    </div>
  );
};

export default StaffQueue;
