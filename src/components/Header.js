import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import { FiLogOut, FiBell, FiDatabase } from 'react-icons/fi';

export default function Header() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleBackup = async () => {
    if (window.electronAPI) {
      await window.electronAPI.backupDatabase();
    }
  };

  return (
    <div className="header">
      <div className="header-left">
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {time.toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          {' | '}
          {time.toLocaleTimeString('en-PK')}
        </span>
      </div>
      <div className="header-right">
        <button className="btn btn-secondary btn-sm" onClick={handleBackup} title="Backup Database">
          <FiDatabase /> Backup
        </button>
        <div className="header-user">
          <div className="user-avatar">{user?.full_name?.charAt(0) || 'U'}</div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{user?.full_name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{user?.role}</div>
          </div>
        </div>
        <button className="btn btn-danger btn-sm" onClick={handleLogout}>
          <FiLogOut /> Logout
        </button>
      </div>
    </div>
  );
}
