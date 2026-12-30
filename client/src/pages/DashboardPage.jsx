import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Activity,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { api } from '../api/client';
import {
  SLOTS,
  MAX_READINGS_PER_DAY,
  getTodayString,
  formatReadableDate,
  formatAverage,
  getGlucoseStatus,
} from '../utils/constants';
import MonthlyChart from '../components/MonthlyChart';

export default function DashboardPage({
  user,
  refreshVersion,
  onAddReading,
  onEditReading,
  onDeleteReading,
  onNavigate,
}) {
  const today = getTodayString();
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    api.reports
      .get(today)
      .then((data) => {
        if (!cancelled) setReports(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load dashboard data.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [today, refreshVersion]);

  const daily = reports?.daily;
  const readingBySlot = Object.fromEntries(
    (daily?.readings || []).map((reading) => [reading.slot, reading])
  );
  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hello, {firstName}</h1>
          <p className="page-subtitle">
            Today is {formatReadableDate(today)} · {daily?.count ?? 0} of {MAX_READINGS_PER_DAY}{' '}
            readings logged
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onAddReading({ date: today })}
        >
          <Plus size={17} />
          Add reading
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card loading-state">Loading your dashboard...</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">
                <span>Today&apos;s average</span>
                <Activity size={16} color="var(--primary)" />
              </div>
              <div className="kpi-value">
                {formatAverage(daily?.average)}
                {daily?.average !== null && <span className="kpi-unit">mg/dl</span>}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Highest today</span>
                <ArrowUp size={16} color="var(--warning)" />
              </div>
              <div className="kpi-value">
                {daily?.highest ?? '—'}
                {daily?.highest !== null && <span className="kpi-unit">mg/dl</span>}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Lowest today</span>
                <ArrowDown size={16} color="var(--info)" />
              </div>
              <div className="kpi-value">
                {daily?.lowest ?? '—'}
                {daily?.lowest !== null && <span className="kpi-unit">mg/dl</span>}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Month-to-date avg</span>
                <CheckCircle2 size={16} color="var(--success)" />
              </div>
              <div className="kpi-value">
                {formatAverage(reports?.monthToDate?.average)}
                {reports?.monthToDate?.average !== null && <span className="kpi-unit">mg/dl</span>}
              </div>
            </div>
          </div>

          <div className="dashboard-split">
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Today&apos;s 4 slots</h2>
                  <p className="card-subtitle">
                    {daily?.count === MAX_READINGS_PER_DAY
                      ? 'All 4 readings logged for today!'
                      : `${MAX_READINGS_PER_DAY - (daily?.count || 0)} slot(s) remaining today`}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onNavigate('readings')}
                >
                  All readings
                  <ArrowRight size={14} />
                </button>
              </div>

              <div className="slots-list">
                {SLOTS.map((slot) => {
                  const reading = readingBySlot[slot.key];
                  const status = reading ? getGlucoseStatus(reading.value, reading.slot) : null;

                  return (
                    <div key={slot.key} className={`slot-row ${reading ? 'filled' : ''}`}>
                      <div className="slot-info">
                        <span className="slot-name">{slot.label}</span>
                        <span className="slot-meta">
                          {reading ? (
                            <span className={`badge ${status.className}`}>{status.label}</span>
                          ) : (
                            'Not logged yet'
                          )}
                        </span>
                      </div>

                      {reading ? (
                        <div className="slot-right">
                          <span className="glucose-reading-num">
                            {reading.value}{' '}
                            <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                              mg/dl
                            </span>
                          </span>
                          <div style={{ display: 'flex', gap: 2 }}>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => onEditReading(reading)}
                              title="Edit reading"
                              aria-label={`Edit ${slot.label} reading`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => onDeleteReading(reading)}
                              title="Delete reading"
                              aria-label={`Delete ${slot.label} reading`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onAddReading({ date: today, slot: slot.key })}
                        >
                          <Plus size={14} />
                          Log
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <MonthlyChart
                monthToDate={reports?.monthToDate}
                previousMonth={reports?.previousMonth}
                height={275}
                showSlotFilter={false}
              />
              <div style={{ marginTop: 12, textAlign: 'right' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onNavigate('reports')}
                >
                  Open full reports &amp; date picker
                  <ArrowRight size={14} />
                </button>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
