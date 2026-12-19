import { useEffect, useState } from 'react';
import { branchApi, counterApi, adminApi } from '../../api/client';

const TABS = ['Branches', 'Counters', 'Staff', 'Analytics'];

const AdminDashboard = () => {
  const [tab, setTab] = useState('Branches');
  const [branches, setBranches] = useState([]);

  useEffect(() => {
    branchApi.list().then(({ data }) => setBranches(data.data));
  }, [tab]);

  return (
    <div className="page">
      <h1>Admin dashboard</h1>
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={`tabs__btn ${tab === t ? 'tabs__btn--active' : ''}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Branches' && <BranchesTab branches={branches} refresh={() => branchApi.list().then(({ data }) => setBranches(data.data))} />}
      {tab === 'Counters' && <CountersTab branches={branches} />}
      {tab === 'Staff' && <StaffTab branches={branches} />}
      {tab === 'Analytics' && <AnalyticsTab branches={branches} />}
    </div>
  );
};

// ---------------- Branches ----------------
const BranchesTab = ({ branches, refresh }) => {
  const [form, setForm] = useState({ name: '', type: 'hospital', address: '', city: '', avgServiceTimeMinutes: 10 });
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await branchApi.create(form);
      setForm({ name: '', type: 'hospital', address: '', city: '', avgServiceTimeMinutes: 10 });
      refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-tab">
      <form className="inline-form" onSubmit={handleCreate}>
        <input placeholder="Branch name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          {['hospital', 'bank', 'government', 'college', 'salon', 'service_center', 'medical_store'].map((t) => (
            <option key={t} value={t}>{t.replace('_', ' ')}</option>
          ))}
        </select>
        <input placeholder="Address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <input placeholder="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <button className="btn btn--primary" type="submit" disabled={submitting}>Add branch</button>
      </form>

      <table className="data-table">
        <thead>
          <tr><th>Name</th><th>Type</th><th>City</th><th>Status</th></tr>
        </thead>
        <tbody>
          {branches.map((b) => (
            <tr key={b._id}>
              <td>{b.name}</td>
              <td>{b.type.replace('_', ' ')}</td>
              <td>{b.city}</td>
              <td>{b.isActive ? 'Active' : 'Inactive'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ---------------- Counters ----------------
const CountersTab = ({ branches }) => {
  const [selectedBranch, setSelectedBranch] = useState('');
  const [counters, setCounters] = useState([]);
  const [form, setForm] = useState({ name: '', serviceType: '', avgServiceTimeMinutes: 10 });

  const loadCounters = (branchId) => {
    counterApi.list(branchId).then(({ data }) => setCounters(data.data));
  };

  useEffect(() => {
    if (selectedBranch) loadCounters(selectedBranch);
  }, [selectedBranch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await counterApi.create({ ...form, branch: selectedBranch });
    setForm({ name: '', serviceType: '', avgServiceTimeMinutes: 10 });
    loadCounters(selectedBranch);
  };

  return (
    <div className="admin-tab">
      <select value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value)}>
        <option value="">Select a branch...</option>
        {branches.map((b) => (
          <option key={b._id} value={b._id}>{b.name}</option>
        ))}
      </select>

      {selectedBranch && (
        <>
          <form className="inline-form" onSubmit={handleCreate}>
            <input placeholder="Counter name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input placeholder="Service type" required value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} />
            <input type="number" placeholder="Avg service (min)" value={form.avgServiceTimeMinutes} onChange={(e) => setForm({ ...form, avgServiceTimeMinutes: Number(e.target.value) })} />
            <button className="btn btn--primary" type="submit">Add counter</button>
          </form>

          <table className="data-table">
            <thead><tr><th>Name</th><th>Service</th><th>Assigned staff</th><th>Status</th></tr></thead>
            <tbody>
              {counters.map((c) => (
                <tr key={c._id}>
                  <td>{c.name}</td>
                  <td>{c.serviceType}</td>
                  <td>{c.assignedStaff?.name || '—'}</td>
                  <td>{c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
};

// ---------------- Staff ----------------
const StaffTab = ({ branches }) => {
  const [staff, setStaff] = useState([]);
  const [counters, setCounters] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'staff', branch: '', counter: '' });

  const loadStaff = () => adminApi.listStaff().then(({ data }) => setStaff(data.data));

  useEffect(() => {
    loadStaff();
  }, []);

  useEffect(() => {
    if (form.branch) counterApi.list(form.branch).then(({ data }) => setCounters(data.data));
  }, [form.branch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await adminApi.createStaff(form);
    setForm({ name: '', email: '', phone: '', password: '', role: 'staff', branch: '', counter: '' });
    loadStaff();
  };

  const toggleStatus = async (id, isActive) => {
    await adminApi.setStaffStatus(id, !isActive);
    loadStaff();
  };

  return (
    <div className="admin-tab">
      <form className="inline-form inline-form--wrap" onSubmit={handleCreate}>
        <input placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input placeholder="Password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="staff">Staff</option>
          <option value="admin">Admin</option>
        </select>
        <select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
          <option value="">Branch (optional)</option>
          {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </select>
        <select value={form.counter} onChange={(e) => setForm({ ...form, counter: e.target.value })} disabled={!form.branch}>
          <option value="">Counter (optional)</option>
          {counters.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <button className="btn btn--primary" type="submit">Create account</button>
      </form>

      <table className="data-table">
        <thead><tr><th>Name</th><th>Role</th><th>Branch</th><th>Counter</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {staff.map((s) => (
            <tr key={s._id}>
              <td>{s.name}</td>
              <td>{s.role}</td>
              <td>{s.branch?.name || '—'}</td>
              <td>{s.counter?.name || '—'}</td>
              <td>{s.isActive ? 'Active' : 'Deactivated'}</td>
              <td>
                <button className="btn btn--ghost btn--sm" onClick={() => toggleStatus(s._id, s.isActive)}>
                  {s.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ---------------- Analytics ----------------
const AnalyticsTab = ({ branches }) => {
  const [selectedBranch, setSelectedBranch] = useState('');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (selectedBranch) adminApi.todayAnalytics(selectedBranch).then(({ data }) => setStats(data.data));
  }, [selectedBranch]);

  return (
    <div className="admin-tab">
      <select value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value)}>
        <option value="">Select a branch...</option>
        {branches.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
      </select>

      {stats && (
        <div className="stat-grid">
          <div className="stat-card"><span className="stat-card__value">{stats.totalTokens}</span><span>Total tokens today</span></div>
          <div className="stat-card"><span className="stat-card__value">{stats.completed}</span><span>Completed</span></div>
          <div className="stat-card"><span className="stat-card__value">{stats.waiting}</span><span>Waiting now</span></div>
          <div className="stat-card"><span className="stat-card__value">{stats.cancelled}</span><span>Cancelled</span></div>
          <div className="stat-card"><span className="stat-card__value">{stats.noShow}</span><span>No-shows</span></div>
          <div className="stat-card"><span className="stat-card__value">{stats.avgActualWaitMinutes}m</span><span>Avg. actual wait</span></div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
