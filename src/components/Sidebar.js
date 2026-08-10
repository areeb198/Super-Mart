import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FiHome, FiShoppingCart, FiUsers, FiPackage, FiTruck, FiDollarSign, FiBarChart2, FiUserPlus, FiSettings, FiChevronLeft, FiChevronRight, FiBook } from 'react-icons/fi';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: FiHome },
  { path: '/pos', label: 'POS / Billing', icon: FiShoppingCart },
  { path: '/khata', label: 'Khata Ledger', icon: FiBook },
  { path: '/customers', label: 'Customers', icon: FiUsers },
  { path: '/inventory', label: 'Inventory', icon: FiPackage },
  { path: '/purchases', label: 'Purchases', icon: FiTruck },
  { path: '/suppliers', label: 'Suppliers', icon: FiTruck },
  { path: '/expenses', label: 'Expenses', icon: FiDollarSign },
  { path: '/reports', label: 'Reports', icon: FiBarChart2 },
  { path: '/users', label: 'Users', icon: FiUserPlus },
  { path: '/settings', label: 'Settings', icon: FiSettings },
];

export default function Sidebar({ collapsed, onToggle }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">SM</div>
        <div className="sidebar-title">SuperMart</div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <div
            key={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <item.icon />
            <span className="nav-text">{item.label}</span>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-toggle" onClick={onToggle}>
          {collapsed ? <FiChevronRight /> : <FiChevronLeft />}
          <span className="sidebar-footer-text">Collapse</span>
        </button>
      </div>
    </div>
  );
}
