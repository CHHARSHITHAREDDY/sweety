import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, AlertCircle, Droplet, X } from 'lucide-react';
import { api } from '../api/client';
import {
  getTodayString,
  formatReadableDate,
  getGlucoseStatus,
} from '../utils/constants';
import Pagination from '../components/Pagination';

export default function ReadingsPage({
  refreshVersion,
  onAddReading,
  onEditReading,
  onDeleteReading,
}) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dateFilter, setDateFilter] = useState('');
  const [data, setData] = useState({ readings: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    api.readings
      .list({ page, limit, date: dateFilter })
      .then((res) => {
        if (!cancelled) {
          setData(res);
          // If deleting the last item on a page leaves it empty, step back a page.
          if (res.readings.length === 0 && page > 1 && res.pagination.total > 0) {
            setPage(res.pagination.totalPages);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load readings.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, limit, dateFilter, refreshVersion]);

  function handleDateChange(value) {
    setDateFilter(value);
    setPage(1);
  }

  function handleLimitChange(nextLimit) {
    setLimit(nextLimit);
    setPage(1);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Readings</h1>
          <p className="page-subtitle">
            Browse, filter, edit, and manage all your recorded blood glucose readings.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onAddReading({ date: dateFilter || getTodayString() })}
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

      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <label htmlFor="readings-date-filter" className="form-label" style={{ margin: 0 }}>
              Filter by date
            </label>
            <input
              id="readings-date-filter"
              type="date"
              max={getTodayString()}
              className="form-input"
              style={{ width: 'auto', padding: '7px 10px' }}
              value={dateFilter}
              onChange={(e) => handleDateChange(e.target.value)}
            />
            {dateFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => handleDateChange('')}
              >
                <X size={14} />
                Clear
              </button>
            )}
          </div>

          {data.pagination && (
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {data.pagination.total} total reading{data.pagination.total === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="loading-state">Loading readings...</div>
        ) : data.readings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Droplet size={20} />
            </div>
            <h4>No readings found</h4>
            <p>
              {dateFilter
                ? `No readings recorded on ${formatReadableDate(dateFilter)}.`
                : 'Start by adding your first glucose reading.'}
            </p>
            <div style={{ marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onAddReading({ date: dateFilter || getTodayString() })}
              >
                <Plus size={15} />
                Add reading
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time slot</th>
                    <th>Glucose</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.readings.map((reading) => {
                    const status = getGlucoseStatus(reading.value, reading.slot);
                    return (
                      <tr key={reading.id}>
                        <td style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {formatReadableDate(reading.date)}
                        </td>
                        <td>{reading.slotLabel}</td>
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
                            aria-label={`Edit reading on ${reading.date} ${reading.slotLabel}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => onDeleteReading(reading)}
                            title="Delete reading"
                            aria-label={`Delete reading on ${reading.date} ${reading.slotLabel}`}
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

            <Pagination
              pagination={data.pagination}
              onPageChange={setPage}
              onLimitChange={handleLimitChange}
            />
          </>
        )}
      </div>
    </div>
  );
}
