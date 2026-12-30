import { Calendar } from 'lucide-react';
import { formatAverage } from '../utils/constants';

export default function ReportCard({ title, summary, highlight = false, emptyHint }) {
  const hasData = summary && summary.count > 0;

  return (
    <div className={`report-card ${highlight ? 'highlight' : ''}`}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <h3 className="card-title" style={{ fontSize: '1.08rem' }}>
            {title}
          </h3>
          {summary?.label && (
            <span className="report-range-badge" style={{ marginTop: 8 }}>
              {summary.label}
            </span>
          )}
        </div>
      </div>

      {hasData ? (
        <div className="report-stats">
          <div className="stat-box">
            <div className="stat-box-label">Average</div>
            <div className="stat-box-value">
              {formatAverage(summary.average)}
              <small>mg/dl</small>
            </div>
          </div>
          <div className="stat-box">
            <div className="stat-box-label">Readings</div>
            <div className="stat-box-value">{summary.count}</div>
          </div>
          <div className="stat-box">
            <div className="stat-box-label">Highest</div>
            <div className="stat-box-value">
              {summary.highest}
              <small>mg/dl</small>
            </div>
          </div>
          <div className="stat-box">
            <div className="stat-box-label">Lowest</div>
            <div className="stat-box-value">
              {summary.lowest}
              <small>mg/dl</small>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty-state" style={{ padding: '22px 10px' }}>
          <div className="empty-state-icon">
            <Calendar size={20} />
          </div>
          <h4>No readings yet</h4>
          <p>{emptyHint || 'Log readings in this period to see summary stats.'}</p>
        </div>
      )}
    </div>
  );
}
