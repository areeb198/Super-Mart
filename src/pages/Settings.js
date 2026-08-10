import React, { useState, useEffect } from 'react';
import { FiSettings, FiSave, FiDatabase, FiUpload } from 'react-icons/fi';

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadSettings(); }, []);

  const loadSettings = async () => {
    const result = await window.electronAPI.getSettings();
    setSettings(result);
    setLoading(false);
  };

  const save = async () => {
    await window.electronAPI.updateSettings(settings);
    alert('Settings saved successfully!');
  };

  const handleBackup = async () => {
    const result = await window.electronAPI.backupDatabase();
    if (result.success) alert(`Backup saved to: ${result.path}`);
  };

  const handleRestore = async () => {
    if (window.confirm('Are you sure? This will replace all current data!')) {
      const result = await window.electronAPI.restoreDatabase();
      if (result.success) {
        alert('Database restored successfully! Please restart the application.');
        window.location.reload();
      }
    }
  };

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Settings & Configuration</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Shop Profile */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><FiSettings /> Shop Profile</h3>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Shop Name</label>
              <input type="text" className="form-control" value={settings?.shop_name || ''} onChange={e => setSettings({...settings, shop_name: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <textarea className="form-control" value={settings?.address || ''} onChange={e => setSettings({...settings, address: e.target.value})} rows={2} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input type="text" className="form-control" value={settings?.phone || ''} onChange={e => setSettings({...settings, phone: e.target.value})} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">NTN Number</label>
                <input type="text" className="form-control" value={settings?.ntn || ''} onChange={e => setSettings({...settings, ntn: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">GST Number</label>
                <input type="text" className="form-control" value={settings?.gst_number || ''} onChange={e => setSettings({...settings, gst_number: e.target.value})} />
              </div>
            </div>
          </div>
        </div>

        {/* Tax & Receipt */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tax & Receipt Settings</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">GST Rate (%)</label>
                <input type="number" className="form-control" value={settings?.gst_rate || 0} onChange={e => setSettings({...settings, gst_rate: parseFloat(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label className="form-label">PST Rate (%)</label>
                <input type="number" className="form-control" value={settings?.pst_rate || 0} onChange={e => setSettings({...settings, pst_rate: parseFloat(e.target.value) || 0})} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Tax Inclusive Pricing</label>
              <select className="form-control" value={settings?.tax_inclusive || 0} onChange={e => setSettings({...settings, tax_inclusive: parseInt(e.target.value)})}>
                <option value={0}>Tax Exclusive (added at checkout)</option>
                <option value={1}>Tax Inclusive (included in price)</option>
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Receipt Size</label>
                <select className="form-control" value={settings?.receipt_size || 'A6'} onChange={e => setSettings({...settings, receipt_size: e.target.value})}>
                  <option value="A5">A5</option>
                  <option value="A6">A6 (Thermal)</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Bill Prefix</label>
                <input type="text" className="form-control" value={settings?.receipt_prefix || ''} onChange={e => setSettings({...settings, receipt_prefix: e.target.value})} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Receipt Footer Message</label>
              <textarea className="form-control" value={settings?.receipt_footer || ''} onChange={e => setSettings({...settings, receipt_footer: e.target.value})} rows={2} />
            </div>
          </div>
        </div>

        {/* Database */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header">
            <h3 className="card-title"><FiDatabase /> Database Backup & Restore</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-primary" onClick={handleBackup}><FiDatabase /> Backup Database</button>
              <button className="btn btn-warning" onClick={handleRestore}><FiUpload /> Restore Database</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 12 }}>
              Regular backup karein taake data safe rahe. Backup file desktop pe save hogi.
            </p>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary btn-lg" onClick={save}><FiSave /> Save Settings</button>
      </div>
    </div>
  );
}
