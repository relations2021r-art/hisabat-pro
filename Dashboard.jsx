import React, { useState, useEffect } from 'react';
import {
  getTotalCustomers,
  getTotalDebt,
  getTodaySales,
  getTodayPayments,
  getTotalPurchases,
  getDebtorsCount
} from './database';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalDebt: 0,
    todaySales: 0,
    todayPayments: 0,
    totalPurchases: 0,
    debtorsCount: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchStats = async () => {
      try {
        setLoading(true);
        const [
          customers,
          debt,
          sales,
          payments,
          purchases,
          debtors
        ] = await Promise.all([
          getTotalCustomers(),
          getTotalDebt(),
          getTodaySales(),
          getTodayPayments(),
          getTotalPurchases(),
          getDebtorsCount()
        ]);

        if (isMounted) {
          setStats({
            totalCustomers: customers || 0,
            totalDebt: debt || 0,
            todaySales: sales || 0,
            todayPayments: payments || 0,
            totalPurchases: purchases || 0,
            debtorsCount: debtors || 0
          });
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) setLoading(false);
      }
    };
    fetchStats();
    return () => { isMounted = false; };
  }, []);

  const formatCurrency = (amount) => `₪ ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  return (
    <div dir="rtl" style={{ backgroundColor: '#0D1117', color: '#E6EDF3', minHeight: '100vh', padding: '24px', fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 'bold', margin: '0 0 8px 0', color: '#E6EDF3' }}>Hisabat Pro — لوحة التحكم</h1>
      </header>
      {loading ? <div>جاري التحميل...</div> : <div>إجمالي الزبائن: {stats.totalCustomers}</div>}
    </div>
  );
};

export default Dashboard;
