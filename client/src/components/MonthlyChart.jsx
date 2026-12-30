import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { SLOTS, formatReadableDate, formatShortDate } from '../utils/constants';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 2 }}>
        {formatReadableDate(point.date)}
      </div>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{point.slotLabel}</div>
      <div className="chart-tooltip-value">{point.value} mg/dl</div>
    </div>
  );
}

export default function MonthlyChart({
  monthToDate,
  previousMonth,
  height = 290,
  defaultPeriod = 'monthToDate',
  showSlotFilter = true,
}) {
  const [period, setPeriod] = useState(defaultPeriod);
  const [slotFilter, setSlotFilter] = useState('all');

  const activeSummary = period === 'monthToDate' ? monthToDate : previousMonth;

  const chartData = useMemo(() => {
    const rows = activeSummary?.readings || [];
    const filtered = slotFilter === 'all' ? rows : rows.filter((r) => r.slot === slotFilter);
    return filtered.map((reading, index) => ({
      ...reading,
      idx: index,
      shortDate: formatShortDate(reading.date),
    }));
  }, [activeSummary, slotFilter]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Glucose Trend</h3>
          <p className="card-subtitle">
            {activeSummary?.label || 'Readings over time'}
            {chartData.length > 0 ? ` · ${chartData.length} reading${chartData.length === 1 ? '' : 's'}` : ''}
          </p>
        </div>

        <div className="filter-group">
          {showSlotFilter && (
            <select
              className="form-select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
              value={slotFilter}
              onChange={(e) => setSlotFilter(e.target.value)}
              aria-label="Filter chart by time slot"
            >
              <option value="all">All slots</option>
              {SLOTS.map((slot) => (
                <option key={slot.key} value={slot.key}>
                  {slot.label}
                </option>
              ))}
            </select>
          )}

          <div className="segmented" role="tablist" aria-label="Chart date range">
            <button
              type="button"
              role="tab"
              aria-selected={period === 'monthToDate'}
              className={period === 'monthToDate' ? 'active' : ''}
              onClick={() => setPeriod('monthToDate')}
            >
              Month-to-date
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={period === 'previousMonth'}
              className={period === 'previousMonth' ? 'active' : ''}
              onClick={() => setPeriod('previousMonth')}
            >
              Previous month
            </button>
          </div>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="empty-state" style={{ padding: '48px 16px' }}>
          <div className="empty-state-icon">
            <TrendingUp size={20} />
          </div>
          <h4>No readings to chart</h4>
          <p>
            No readings match this period{slotFilter !== 'all' ? ' and slot filter' : ''}.
          </p>
        </div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 18, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
                minTickGap={22}
              />
              <YAxis
                domain={[
                  (min) => Math.max(40, Math.floor((min - 15) / 10) * 10),
                  (max) => Math.min(600, Math.ceil((max + 15) / 10) * 10),
                ]}
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={70}
                stroke="#3b82f6"
                strokeDasharray="4 4"
                strokeOpacity={0.6}
                label={{ value: '70', position: 'insideTopRight', fill: '#3b82f6', fontSize: 11 }}
              />
              <ReferenceLine
                y={180}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                strokeOpacity={0.65}
                label={{ value: '180', position: 'insideTopRight', fill: '#d97706', fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#0d9488"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#0d9488', stroke: '#ffffff', strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: '#0f766e', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
