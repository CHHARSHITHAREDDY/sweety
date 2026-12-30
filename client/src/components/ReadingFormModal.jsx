import { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  SLOTS,
  MIN_GLUCOSE_VALUE,
  MAX_GLUCOSE_VALUE,
  getTodayString,
} from '../utils/constants';

function validateForm({ date, slot, value }) {
  const errors = {};
  const today = getTodayString();

  if (!date) {
    errors.date = 'Please select a date.';
  } else if (date > today) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!slot) {
    errors.slot = 'Please select a time slot.';
  }

  const trimmed = String(value ?? '').trim();
  if (trimmed === '') {
    errors.value = 'Please enter a glucose value.';
  } else if (!/^-?\d+$/.test(trimmed)) {
    errors.value = `Value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dl.`;
  } else {
    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < MIN_GLUCOSE_VALUE || num > MAX_GLUCOSE_VALUE) {
      errors.value = `Value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dl.`;
    }
  }

  return errors;
}

export default function ReadingFormModal({
  isOpen,
  initialReading = null,
  defaultDate,
  defaultSlot,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialReading);
  const [date, setDate] = useState(getTodayString());
  const [slot, setSlot] = useState(SLOTS[0].key);
  const [value, setValue] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [topError, setTopError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});
    setTopError('');
    if (initialReading) {
      setDate(initialReading.date);
      setSlot(initialReading.slot);
      setValue(String(initialReading.value));
    } else {
      setDate(defaultDate || getTodayString());
      setSlot(defaultSlot || SLOTS[0].key);
      setValue('');
    }
  }, [isOpen, initialReading, defaultDate, defaultSlot]);

  if (!isOpen) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setTopError('');

    const errors = validateForm({ date, slot, value });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        date,
        slot,
        value: Number(String(value).trim()),
      });
      onClose();
    } catch (err) {
      if (err.errors && typeof err.errors === 'object') {
        setFieldErrors(err.errors);
      }
      setTopError(err.message || 'Could not save reading.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="reading-modal-title" className="modal-title">
            {isEditing ? 'Edit reading' : 'Add glucose reading'}
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
            disabled={submitting}
          >
            <X size={18} />
          </button>
        </div>

        {topError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{topError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="reading-date" className="form-label">
              Date
            </label>
            <input
              id="reading-date"
              type="date"
              max={getTodayString()}
              className={`form-input ${fieldErrors.date ? 'has-error' : ''}`}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setFieldErrors((prev) => ({ ...prev, date: undefined }));
                setTopError('');
              }}
            />
            {fieldErrors.date && <span className="form-error">{fieldErrors.date}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reading-slot" className="form-label">
              Time slot
            </label>
            <select
              id="reading-slot"
              className={`form-select ${fieldErrors.slot ? 'has-error' : ''}`}
              value={slot}
              onChange={(e) => {
                setSlot(e.target.value);
                setFieldErrors((prev) => ({ ...prev, slot: undefined }));
                setTopError('');
              }}
            >
              {SLOTS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
            {fieldErrors.slot && <span className="form-error">{fieldErrors.slot}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reading-value" className="form-label">
              Glucose value (mg/dl)
            </label>
            <input
              id="reading-value"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 118"
              autoFocus
              className={`form-input ${fieldErrors.value ? 'has-error' : ''}`}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setFieldErrors((prev) => ({ ...prev, value: undefined }));
                setTopError('');
              }}
            />
            {fieldErrors.value ? (
              <span className="form-error">{fieldErrors.value}</span>
            ) : (
              <span className="form-hint">Enter a whole number between 40 and 600 mg/dl.</span>
            )}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Add reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
