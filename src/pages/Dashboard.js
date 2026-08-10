import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShoppingCart, FiDollarSign, FiUsers, FiPackage, FiTrendingUp, FiTrendingDown, FiAlertTriangle, FiCreditCard } from 'react-icons/fi';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const result = await window.electronAPI.getDashboardData();
    setData(result);
  };

  if (!data) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Dashboard</h2>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/pos')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon blue"><FiShoppingCart /></div>
          <div className="stat-info">
            <h3>PKR {data.dailySales?.toLocaleString() || 0}</h3>
            <p>Today's Sales ({data.dailyTransactions || 0} transactions)</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green"><FiDollarSign /></div>
          <div className="stat-info">
            <h3>PKR {data.netProfit?.toLocaleString() || 0}</h3>
            <p>Today's Net Profit</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon red"><FiTrendingDown /></div>
          <div className="stat-info">
            <h3>PKR {data.dailyExpenses?.toLocaleString() || 0}</h3>
            <p>Today's Expenses</p>
          </div>
        </div>

        <div className="stat-card" onClick={() => navigate('/khata')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon yellow"><FiCreditCard /></div>
          <div className="stat-info">
            <h3>PKR {data.totalReceivables?.toLocaleString() || 0}</h3>
            <p>Total Receivables (Khata)</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple"><FiUsers /></div>
          <div className="stat-info">
            <h3>PKR {data.totalPayables?.toLocaleString() || 0}</h3>
            <p>Total Payables (Suppliers)</p>
          </div>
        </div>

        <div className="stat-card" onClick={() => navigate('/inventory')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon cyan"><FiPackage /></div>
          <div className="stat-info">
            <h3>{data.totalProducts || 0}</h3>
            <p>Total Products {data.lowStockCount > 0 && <span className="badge badge-danger" style={{ marginLeft: 6 }}><FiAlertTriangle /> {data.lowStockCount} Low</span>}</p>
          </div>
        </div>
      </div>

      {data.lowStockCount > 0 && (
        <div className="alert alert-warning">
          <FiAlertTriangle />
          <span><strong>{data.lowStockCount} products</strong> are running low on stock. Please restock soon.</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Sales</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/reports')}>View All</button>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Method</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSales?.length > 0 ? data.recentSales.map(sale => (
                  <tr key={sale.id}>
                    <td>{sale.invoice_number}</td>
                    <td>{sale.customer_name || 'Walk-in'}</td>
                    <td style={{ fontWeight: 600 }}>PKR {sale.total?.toLocaleString()}</td>
                    <td><span className={`badge badge-${sale.payment_method === 'cash' ? 'success' : 'warning'}`}>{sale.payment_method}</span></td>
                  </tr>
                )) : (
                  <tr><td colSpan="4" style={{ textAlign: 'center', padding: 20, color: 'var(--text-light)' }}>No sales today</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="btn btn-primary" onClick={() => navigate('/pos')} style={{ justifyContent: 'center', padding: 16 }}>
                <FiShoppingCart /> New Sale
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/khata')} style={{ justifyContent: 'center', padding: 16 }}>
                <FiCreditCard /> Khata Ledger
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/inventory')} style={{ justifyContent: 'center', padding: 16 }}>
                <FiPackage /> Inventory
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/purchases')} style={{ justifyContent: 'center', padding: 16 }}>
                <FiTrendingUp /> Add Purchase
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
