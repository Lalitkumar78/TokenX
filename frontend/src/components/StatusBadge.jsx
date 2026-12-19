const STATUS_LABELS = {
  waiting: 'Waiting',
  called: 'Called',
  serving: 'Being served',
  completed: 'Completed',
  skipped: 'Skipped',
  cancelled: 'Cancelled',
  no_show: 'No-show',
  scheduled: 'Scheduled',
  checked_in: 'Checked in',
  rescheduled: 'Rescheduled',
};

const StatusBadge = ({ status }) => {
  return <span className={`badge badge--${status}`}>{STATUS_LABELS[status] || status}</span>;
};

export default StatusBadge;
