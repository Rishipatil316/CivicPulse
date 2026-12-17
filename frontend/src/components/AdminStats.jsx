import { useState, useEffect } from 'react';
import { getStats } from '../api/issueApi';

function AdminStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getStats();
      setStats(response.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="stats-loading">
        <span className="spinner-large"></span>
        <p>Loading analytics data...</p>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger">{error} <button type="button" className="underline cursor-pointer" onClick={fetchStats}>Retry</button></div>;
  }

  if (!stats) return null;

  const getPercent = (value) => {
    if (!stats.total) return 0;
    return Math.round((value / stats.total) * 100);
  };

  return (
    <div className="admin-stats-container animated-fade-in">
      <div className="stats-summary-header">
        <h2>📊 Administrative Analytics</h2>
        <p>Overview of reported community problems and resolution progress.</p>
        <button onClick={fetchStats} className="btn-refresh-stats">
          🔄 Refresh Data
        </button>
      </div>

      {/* Stats Cards Row */}
      <div className="stats-grid">
        <div className="stat-card stat-total">
          <div className="stat-icon">📋</div>
          <div className="stat-info">
            <span className="stat-label">Total Reports</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-progress-bar">
            <div className="progress-fill" style={{ width: '100%' }}></div>
          </div>
        </div>

        <div className="stat-card stat-pending">
          <div className="stat-icon">⏳</div>
          <div className="stat-info">
            <span className="stat-label">Pending</span>
            <span className="stat-value">{stats.pending}</span>
          </div>
          <div className="stat-progress-bar">
            <div className="progress-fill" style={{ width: `${getPercent(stats.pending)}%` }}></div>
          </div>
          <span className="stat-percentage">{getPercent(stats.pending)}% of total</span>
        </div>

        <div className="stat-card stat-progress">
          <div className="stat-icon">⚙️</div>
          <div className="stat-info">
            <span className="stat-label">In Progress</span>
            <span className="stat-value">{stats.inProgress}</span>
          </div>
          <div className="stat-progress-bar">
            <div className="progress-fill" style={{ width: `${getPercent(stats.inProgress)}%` }}></div>
          </div>
          <span className="stat-percentage">{getPercent(stats.inProgress)}% of total</span>
        </div>

        <div className="stat-card stat-resolved">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <span className="stat-label">Resolved</span>
            <span className="stat-value">{stats.resolved}</span>
          </div>
          <div className="stat-progress-bar">
            <div className="progress-fill" style={{ width: `${getPercent(stats.resolved)}%` }}></div>
          </div>
          <span className="stat-percentage">{getPercent(stats.resolved)}% of total</span>
        </div>
      </div>

      {/* Visual Analytics Sections */}
      <div className="stats-charts-row">
        <div className="stats-chart-card">
          <h3>📂 Reports by Category</h3>
          <div className="category-list">
            {stats.byCategory && stats.byCategory.length > 0 ? (
              stats.byCategory.map((cat) => {
                const percentage = getPercent(cat.count);
                let emoji = '❓';
                if (cat._id === 'Pothole') emoji = '🕳️';
                if (cat._id === 'Garbage') emoji = '🗑️';
                if (cat._id === 'Streetlight') emoji = '💡';
                if (cat._id === 'Water') emoji = '🚰';

                return (
                  <div className="category-item" key={cat._id}>
                    <div className="category-info-row">
                      <span className="category-name">
                        {emoji} {cat._id}
                      </span>
                      <span className="category-count">
                        <strong>{cat.count}</strong> reports ({percentage}%)
                      </span>
                    </div>
                    <div className="category-bar-bg">
                      <div
                        className={`category-bar-fill cat-color-${cat._id}`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="no-data-text">No category data available</p>
            )}
          </div>
        </div>

        <div className="stats-chart-card resolution-rate-card">
          <h3>📈 Resolution Metrics</h3>
          <div className="resolution-gauge-container">
            <div className="resolution-gauge">
              <svg viewBox="0 0 100 100" className="gauge-svg">
                <circle cx="50" cy="50" r="40" className="gauge-track" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="gauge-indicator"
                  style={{
                    strokeDasharray: '251.2',
                    strokeDashoffset: `${251.2 - (251.2 * getPercent(stats.resolved)) / 100}`
                  }}
                />
                <text x="50" y="55" className="gauge-text">
                  {getPercent(stats.resolved)}%
                </text>
              </svg>
            </div>
            <div className="resolution-label-text">
              <h4>Resolution Rate</h4>
              <p>Percentage of total reported issues that are fully resolved.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminStats;
