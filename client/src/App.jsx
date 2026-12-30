import { useState, useEffect, useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { api } from './api/client';
import { getTodayString, formatReadableDate } from './utils/constants';
import Navbar from './components/Navbar';
import ReadingFormModal from './components/ReadingFormModal';
import ConfirmDialog from './components/ConfirmDialog';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ReadingsPage from './pages/ReadingsPage';
import ReportsPage from './pages/ReportsPage';

const VALID_PAGES = new Set(['dashboard', 'readings', 'reports']);

function getInitialPage() {
  const hash = window.location.hash.replace('#', '');
  return VALID_PAGES.has(hash) ? hash : 'dashboard';
}

export default function App() {
  const { user, loading, logout } = useAuth();
  const [activePage, setActivePage] = useState(getInitialPage);
  const [refreshVersion, setRefreshVersion] = useState(0);

  // Add / Edit modal state
  const [formModal, setFormModal] = useState({
    open: false,
    reading: null,
    defaultDate: getTodayString(),
    defaultSlot: 'morning_fasting',
  });

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState('');

  useEffect(() => {
    function handleHashChange() {
      const next = getInitialPage();
      setActivePage(next);
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((page) => {
    setActivePage(page);
    window.location.hash = page;
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshVersion((prev) => prev + 1);
  }, []);

  const openAddModal = useCallback(({ date, slot } = {}) => {
    setFormModal({
      open: true,
      reading: null,
      defaultDate: date || getTodayString(),
      defaultSlot: slot || 'morning_fasting',
    });
  }, []);

  const openEditModal = useCallback((reading) => {
    setFormModal({
      open: true,
      reading,
      defaultDate: reading.date,
      defaultSlot: reading.slot,
    });
  }, []);

  const closeFormModal = useCallback(() => {
    setFormModal((prev) => ({ ...prev, open: false, reading: null }));
  }, []);

  const handleSaveReading = useCallback(
    async (payload) => {
      if (formModal.reading) {
        await api.readings.update(formModal.reading.id, payload);
        setToast('Reading updated.');
      } else {
        await api.readings.create(payload);
        setToast('Reading added.');
      }
      triggerRefresh();
    },
    [formModal.reading, triggerRefresh]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.readings.remove(deleteTarget.id);
      setDeleteTarget(null);
      setToast('Reading deleted.');
      triggerRefresh();
    } catch (err) {
      setDeleteTarget(null);
      setToast(err.message || 'Could not delete reading.');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, triggerRefresh]);

  if (loading) {
    return (
      <div className="app-shell" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div className="loading-state">Loading Sweety...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="app-shell">
      <Navbar activePage={activePage} onNavigate={navigate} user={user} onLogout={logout} />

      <main className="main-container">
        {activePage === 'dashboard' && (
          <DashboardPage
            user={user}
            refreshVersion={refreshVersion}
            onAddReading={openAddModal}
            onEditReading={openEditModal}
            onDeleteReading={setDeleteTarget}
            onNavigate={navigate}
          />
        )}
        {activePage === 'readings' && (
          <ReadingsPage
            refreshVersion={refreshVersion}
            onAddReading={openAddModal}
            onEditReading={openEditModal}
            onDeleteReading={setDeleteTarget}
          />
        )}
        {activePage === 'reports' && (
          <ReportsPage
            refreshVersion={refreshVersion}
            onAddReading={openAddModal}
            onEditReading={openEditModal}
            onDeleteReading={setDeleteTarget}
          />
        )}
      </main>

      <footer className="footer-note">
        Sweety · Blood Glucose Tracker. Status badges are general guides only and not medical advice.
      </footer>

      <ReadingFormModal
        isOpen={formModal.open}
        initialReading={formModal.reading}
        defaultDate={formModal.defaultDate}
        defaultSlot={formModal.defaultSlot}
        onClose={closeFormModal}
        onSubmit={handleSaveReading}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete reading?"
        message={
          deleteTarget
            ? `Remove your ${deleteTarget.slotLabel} reading (${deleteTarget.value} mg/dl) from ${formatReadableDate(deleteTarget.date)}?`
            : ''
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#5eead4" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
