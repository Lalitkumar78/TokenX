import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchApi, counterApi, tokenApi } from '../../api/client';
import NowServingBoard from '../../components/NowServingBoard';

const CustomerHome = () => {
  const navigate = useNavigate();
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [counters, setCounters] = useState([]);
  const [queues, setQueues] = useState({}); // counterId -> { currentlyServing, waitingCount }
  const [booking, setBooking] = useState(null); // counterId currently being booked
  const [message, setMessage] = useState('');

  useEffect(() => {
    branchApi.list().then(({ data }) => setBranches(data.data));
  }, []);

  useEffect(() => {
    if (!selectedBranch) return;
    counterApi.list(selectedBranch._id).then(async ({ data }) => {
      setCounters(data.data);
      const entries = await Promise.all(
        data.data.map(async (c) => {
          const res = await counterApi.queue(c._id);
          return [c._id, res.data.data];
        })
      );
      setQueues(Object.fromEntries(entries));
    });
  }, [selectedBranch]);

  const handleBook = async (counterId) => {
    setBooking(counterId);
    setMessage('');
    try {
      const { data } = await tokenApi.book({ counterId });
      setMessage(`Token ${data.data.displayCode} booked! Estimated wait: ${data.data.estimatedWaitMinutes} min.`);
      setTimeout(() => navigate('/my-tokens'), 1200);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not book token.');
    } finally {
      setBooking(null);
    }
  };

  return (
    <div className="page">
      <h1>Book a token</h1>
      <p className="page__subtitle">Pick a branch, then a counter, and get your place in line — no standing required.</p>

      {message && <div className="alert alert--info">{message}</div>}

      <div className="branch-grid">
        {branches.map((b) => (
          <button
            key={b._id}
            className={`branch-card ${selectedBranch?._id === b._id ? 'branch-card--active' : ''}`}
            onClick={() => setSelectedBranch(b)}
          >
            <span className="branch-card__type">{b.type.replace('_', ' ')}</span>
            <span className="branch-card__name">{b.name}</span>
            <span className="branch-card__city">{b.city}</span>
          </button>
        ))}
      </div>

      {selectedBranch && (
        <div className="counter-section">
          <h2>{selectedBranch.name} — counters</h2>
          <div className="counter-grid">
            {counters.map((c) => (
              <div key={c._id} className="counter-card">
                <NowServingBoard
                  counterLabel={`${c.name} · ${c.serviceType}`}
                  code={queues[c._id]?.queue?.[0]?.displayCode || String(queues[c._id]?.currentlyServing ?? '---')}
                  waitingCount={queues[c._id]?.waitingCount}
                />
                <button
                  className="btn btn--primary"
                  disabled={booking === c._id || c.status !== 'active'}
                  onClick={() => handleBook(c._id)}
                >
                  {booking === c._id ? 'Booking...' : 'Book a token here'}
                </button>
              </div>
            ))}
            {counters.length === 0 && <p>No active counters at this branch right now.</p>}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerHome;
