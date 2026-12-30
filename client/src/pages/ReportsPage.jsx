import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, AlertCircle, CalendarDays } from 'lucide-react';
import { api } from '../api/client';
import {
  getTodayString,
  formatReadableDate,
  getGlucoseStatus,
} from '../utils/constants';
import ReportCard from '../components/ReportCard';
import MonthlyChart from '../components/MonthlyChart';

export default function ReportsPage({
  refreshVersion,
  onAddReading,
  onEditReading,
  onDeleteReading,
}) {
  const today = getTodayString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [dateError, setDateError] = useState('');
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedDate) return;
    if (selectedDate > today) {
      setDateError('Date cannot be in the future.');
      return;
    }
    setDateError('');

    let cancelled = false;
    setLoading(true);
    setError('');

    api.reports
      .get(selectedDate)
      .then((data) => {
        if (!cancelled) setReports(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load reports.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDate, today, refreshVersion]);

  const daily = reports?.daily;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">
            View daily, month-to-date, and previous month glucose summaries.
          </p>
        </div>

        <div className="filter-group">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="report-date-picker" className="form-label" style={{ margin: 0, whiteSpace: 'nowrap' }}>
                Selected date
              </label>
              <input
                id="report-date-picker"
                type="date"
                max={today}
                className={`form-input ${dateError ? 'has-error' : ''}`}
                style={{ width: 'auto', padding: '8px 11px' }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            {dateError && (
              <span className="form-error" style={{ textAlign: 'right' }}>
                {dateError}
              </span>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card loading-state">Generating reports...</div>
      ) : (
        <>
          <div className="reports-grid">
            <ReportCard
              title="Daily Report"
              summary={reports?.daily}
              highlight
              emptyHint={`No readings logged for ${formatReadableDate(selectedDate)}.`}
            />
            <ReportCard
              title="Month-to-Date"
              summary={reports?.monthToDate}
              emptyHint="No readings found between the 1st of the month and the selected date."
            />
            <ReportCard
              title="Monthly Report"
              summary={reports?.previousMonth}
              emptyHint="No readings were logged during the previous month."
            />
          </div>

          <section className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  Daily Readings · {daily?.label || formatReadableDate(selectedDate)}
                </h2>
                <p className="card-subtitle">
                  Each reading recorded on the selected date, ordered by meal slot.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onAddReading({ date: selectedDate <= today ? selectedDate : today })}
              >
                <Plus size={15} />
                Add reading
              </button>
            </div>

            {!daily || daily.readings.length === 0 ? (
              <div className="empty-state" style={{ padding: '28px 16px' }}>
                <div className="empty-state-icon">
                  <CalendarDays size={20} />
                </div>
                <h4>No readings for this date</h4>
                <p>Add a reading for {formatReadableDate(selectedDate)} to see it listed here.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Time slot</th>
                      <th>Glucose value</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {daily.readings.map((reading) => {
                      const status = getGlucoseStatus(reading.value, reading.slot);
                      return (
                        <tr key={reading.id}>
                          <td style={{ fontWeight: 600 }}>{reading.slotLabel}</td>
                          <td>
                            <strong>{reading.value}</strong>{' '}
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                              mg/dl
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${status.className}`}>{status.label}</span>
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => onEditReading(reading)}
                              title="Edit reading"
                              aria-label={`Edit ${reading.slotLabel}`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => onDeleteReading(reading)}
                              title="Delete reading"
                              aria-label={`Delete ${reading.slotLabel}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <MonthlyChart
            monthToDate={reports?.monthToDate}
            previousMonth={reports?.previousMonth}
            height={330}
            defaultPeriod="previousMonth"
            showSlotFilter
          />
        </>
      )}
    </div>
  );
}
