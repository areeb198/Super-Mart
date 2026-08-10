import React, { useState, useEffect } from 'react';
import { FiBarChart2, FiDownload, FiFilter } from 'react-icons/fi';

export default function Reports() {
  const [activeTab, setActiveTab] = useState('sales');
  const [dateFrom, setDateFrom] = useState(new Date().toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [salesSummary, setSalesSummary] = useState(null);
  const [categorySales, setCategorySales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [profitReport, setProfitReport] = useState([]);
  const [paymentReport, setPaymentReport] = useState([]);

  const tabs = [
    { id: 'sales', label: 'Sales Summary' },
    { id: 'category', label: 'Category Sales' },
    { id: 'products', label: 'Top Products' },
    { id: 'profit', label: 'Profit Report' },
    { id: 'payment', label: 'Payment Methods' },
  ];

  useEffect(() => { loadReport(); }, [activeTab]);

  const loadReport = async () => {
    const params = { from: dateFrom, to: dateTo };
    switch (activeTab) {
      case 'sales':
        setSalesSummary(await window.electronAPI.getSalesSummary(params));
        break;
      case 'category':
        setCategorySales(await window.electronAPI.getCategoryWiseSales(params));
        break;
      case 'products':
        setTopProducts(await window.electronAPI.getTopProducts({ ...params, limit: 20 }));
        break;
      case 'profit':
        setProfitReport(await window.electronAPI.getProfitReport(params));
        break;
      case 'payment':
        setPaymentReport(await window.electronAPI.getPaymentMethodReport(params));
        break;
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Reports & Analytics</h2>

      <div className="tabs">
        {tabs.map(tab => (
          <button key={tab.id} className={`tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>
        ))}
      </div>

      <div className="date-range mb-4">
        <span>From:</span>
        <input type="date" className="form-control" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        <span>To:</span>
        <input type="date" className="form-control" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        <button className="btn btn-primary" onClick={loadReport}><FiFilter /> Generate</button>
      </div>

      {activeTab === 'sales' && salesSummary && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><FiBarChart2 /></div>
            <div className="stat-info">
              <h3>PKR {salesSummary.total_sales?.toLocaleString() || 0}</h3>
              <p>Total Sales</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><FiBarChart2 /></div>
            <div className="stat-info">
              <h3>PKR {salesSummary.total_collected?.toLocaleString() || 0}</h3>
              <p>Cash Collected</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon yellow"><FiBarChart2 /></div>
            <div className="stat-info">
              <h3>PKR {salesSummary.total_discount?.toLocaleString() || 0}</h3>
              <p>Total Discount</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red"><FiBarChart2 /></div>
            <div className="stat-info">
              <h3>PKR {salesSummary.total_credit?.toLocaleString() || 0}</h3>
              <p>Credit Sales</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple"><FiBarChart2 /></div>
            <div className="stat-info">
              <h3>PKR {salesSummary.total_tax?.toLocaleString() || 0}</h3>
              <p>Tax Collected</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><FiBarChart2 /></div>
            <div className="stat-info">
              <h3>{salesSummary.transaction_count || 0}</h3>
              <p>Transactions</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'category' && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">Category-wise Sales</h3></div>
          <div className="card-body" style={{ padding: 0 }}>
            <table>
              <thead><tr><th>Category</th><th style={{ textAlign: 'right' }}>Sales Amount</th><th style={{ textAlign: 'right' }}>Quantity Sold</th></tr></thead>
              <tbody>
                {categorySales.map(c => (
                  <tr key={c.category}>
                    <td><strong>{c.category}</strong></td>
                    <td style={{ textAlign: 'right' }}>PKR {c.total_sales?.toLocaleString()}</td>
                    <td style={{ textAlign: 'right' }}>{c.quantity_sold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">Top Selling Products</h3></div>
          <div className="card-body" style={{ padding: 0 }}>
            <table>
              <thead><tr><th>#</th><th>Product</th><th>Barcode</th><th style={{ textAlign: 'right' }}>Qty Sold</th><th style={{ textAlign: 'right' }}>Total Sales</th></tr></thead>
              <tbody>
                {topProducts.map((p, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.barcode}</td>
                    <td style={{ textAlign: 'right' }}>{p.qty_sold}</td>
                    <td style={{ textAlign: 'right' }}>PKR {p.total_sales?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'profit' && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">Profit Report</h3></div>
          <div className="card-body" style={{ padding: 0 }}>
            <table>
              <thead><tr><th>Product</th><th style={{ textAlign: 'right' }}>Qty Sold</th><th style={{ textAlign: 'right' }}>Revenue</th><th style={{ textAlign: 'right' }}>Cost</th><th style={{ textAlign: 'right' }}>Profit</th></tr></thead>
              <tbody>
                {profitReport.map((p, i) => (
                  <tr key={i}>
                    <td><strong>{p.name}</strong></td>
                    <td style={{ textAlign: 'right' }}>{p.qty_sold}</td>
                    <td style={{ textAlign: 'right' }}>PKR {p.revenue?.toLocaleString()}</td>
                    <td style={{ textAlign: 'right' }}>PKR {p.cost?.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', color: p.profit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 700 }}>PKR {p.profit?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'payment' && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">Payment Method Report</h3></div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              {paymentReport.map(p => (
                <div key={p.payment_method} className="stat-card">
                  <div className="stat-info">
                    <h3>PKR {p.total_amount?.toLocaleString()}</h3>
                    <p style={{ textTransform: 'capitalize' }}>{p.payment_method} ({p.count} transactions)</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
