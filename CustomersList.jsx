import React, { useState, useEffect } from 'react';
import { getCustomers, addCustomer as dbAddCustomer, editCustomer as dbEditCustomer, deleteCustomer as dbDeleteCustomer } from './database';
import AddEditCustomerModal from './AddEditCustomerModal';

const CustomersList = ({
  customers: initialCustomers = [],
  onAddCustomer,
  onViewCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onSmsCustomer,
  onImport
}) => {
  const [customersList, setCustomersList] = useState(initialCustomers);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyDebtors, setShowOnlyDebtors] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeCustomer, setActiveCustomer] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const data = await getCustomers();
        if (isMounted && data) {
          setCustomersList(data);
        }
      } catch (err) {
        console.warn('Failed loading customers:', err);
      }
    };
    loadData();
    return () => { isMounted = false; };
  }, []);

  const handleOpenAddModal = () => {
    if (onAddCustomer) {
      onAddCustomer();
    } else {
      setActiveCustomer(null);
      setIsModalOpen(true);
    }
  };

  const handleOpenEditModal = (customer) => {
    if (onEditCustomer) {
      onEditCustomer(customer);
    } else {
      setActiveCustomer(customer);
      setIsModalOpen(true);
    }
  };

  const handleDelete = async (customer) => {
    if (onDeleteCustomer) {
      onDeleteCustomer(customer);
      return;
    }
    if (window.confirm(`هل أنت متأكد من حذف الزبون "${customer.name}" وكافة معاملاته؟`)) {
      try {
        await dbDeleteCustomer(customer.id);
        const updated = await getCustomers();
        setCustomersList(updated);
      } catch (err) {
        alert(err.message || 'حدث خطأ أثناء حذف الزبون');
      }
    }
  };

  const handleSaveModal = async (payload, customerId) => {
    if (customerId) {
      await dbEditCustomer(customerId, payload);
    } else {
      await dbAddCustomer(payload);
    }
    const updated = await getCustomers();
    setCustomersList(updated);
  };

  const handleSms = (customer) => {
    if (onSmsCustomer) {
      onSmsCustomer(customer);
      return;
    }
    const debt = Number(customer.balance || 0);
    const limit = Number(customer.credit_limit !== undefined ? customer.credit_limit : (customer.creditLimit || 0));
    const debtRatioStr = limit > 0 ? ` (بنسبة دين ${((debt / limit) * 100).toFixed(1)}% من سقف الائتمان)` : '';
    const phone = customer.phone || 'غير مسجل';
    const message = `عزيزي الزبون ${customer.name} (رقم الهاتف: ${phone}): نذكركم بأن إجمالي رصيد الدين المستحق عليكم هو ${debt} ₪${debtRatioStr}. يرجى التكرم بالسداد وشكراً لكم مع تحيات ساهر كلاب.`;

    if (customer.phone && customer.phone.trim() !== '') {
      window.location.href = `sms:${customer.phone}?body=${encodeURIComponent(message)}`;
    } else {
      alert(`تذكير بمطالبة مالية:\n${message}`);
    }
  };

  // Filter customers by search query (name or phone) and debtors filter
  const filteredCustomers = customersList.filter(customer => {
    const matchesSearch =
      (customer.name && customer.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (customer.phone && customer.phone.includes(searchQuery));
    
    const matchesDebtors = showOnlyDebtors ? (customer.balance || 0) > 0 : true;

    return matchesSearch && matchesDebtors;
  });

  const formatCurrency = (amount) => {
    return `₪ ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div
      dir="rtl"
      style={{
        backgroundColor: '#0D1117',
        color: '#E6EDF3',
        minHeight: '100vh',
        padding: '24px',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* Top Header & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 8px 0', color: '#E6EDF3' }}>
            قائمة الزبائن
          </h1>
          <p style={{ fontSize: '14px', color: '#8B949E', margin: 0 }}>
            إدارة الديون وسقوف الائتمان ومتابعة الحسابات
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {onImport && (
            <button
              onClick={onImport}
              style={{
                backgroundColor: 'transparent',
                color: '#8B5CF6',
                border: '1px solid #8B5CF6',
                padding: '10px 16px',
                borderRadius: '8px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              📥 استيراد (Excel/PDF)
            </button>
          )}

          <button
            onClick={handleOpenAddModal}
            style={{
              backgroundColor: '#2D6AE0',
              color: '#FFFFFF',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }}
          >
            ➕ إضافة زبون
          </button>
        </div>
      </div>

      {/* Search Bar & Filters */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1 1 300px', position: 'relative' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 بحث بالاسم أو رقم الهاتف..."
            style={{
              width: '100%',
              backgroundColor: '#1C2128',
              border: '1px solid #21262D',
              borderRadius: '8px',
              padding: '12px 16px',
              color: '#E6EDF3',
              fontSize: '14px',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: showOnlyDebtors ? 'rgba(248, 81, 73, 0.15)' : '#161B22',
            border: `1px solid ${showOnlyDebtors ? '#F85149' : '#21262D'}`,
            padding: '10px 16px',
            borderRadius: '8px',
            color: showOnlyDebtors ? '#F85149' : '#8B949E',
            fontWeight: 'bold',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          <input
            type="checkbox"
            checked={showOnlyDebtors}
            onChange={(e) => setShowOnlyDebtors(e.target.checked)}
            style={{ accentColor: '#F85149', cursor: 'pointer' }}
          />
          المدينون فقط (ديون نشطة)
        </label>
      </div>

      {/* Customers Table */}
      <div
        style={{
          backgroundColor: '#161B22',
          border: '1px solid #21262D',
          borderRadius: '12px',
          overflowX: 'auto',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
          <thead>
            <tr style={{ backgroundColor: '#21262D', color: '#E6EDF3', borderBottom: '1px solid #30363D' }}>
              <th style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 'bold' }}>الاسم</th>
              <th style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 'bold' }}>الهاتف</th>
              <th style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 'bold' }}>المديونية / الرصيد</th>
              <th style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 'bold' }}>سقف الائتمان</th>
              <th style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 'bold' }}>تاريخ الإنشاء</th>
              <th style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 'bold', textAlign: 'center' }}>SMS</th>
              <th style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 'bold', textAlign: 'center' }}>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ padding: '48px', textAlign: 'center', color: '#8B949E', fontSize: '15px' }}>
                  لا يوجد زبائن مطابقون لشرط البحث أو التصفية
                </td>
              </tr>
            ) : (
              filteredCustomers.map((customer, idx) => {
                const balance = customer.balance || 0;
                const creditLimit = customer.creditLimit || 0;
                const isDebtor = balance > 0;
                const hasCredit = balance < 0;

                return (
                  <tr
                    key={customer.id || idx}
                    style={{
                      borderBottom: idx === filteredCustomers.length - 1 ? 'none' : '1px solid #21262D',
                      transition: 'background-color 0.2s',
                      backgroundColor: idx % 2 === 0 ? '#161B22' : '#1C2128'
                    }}
                  >
                    {/* Customer Name */}
                    <td style={{ padding: '14px 16px', fontWeight: 'bold', color: '#2D6AE0' }}>
                      <span
                        onClick={() => onViewCustomer && onViewCustomer(customer)}
                        style={{ cursor: 'pointer', textDecoration: 'hover ? underline : none' }}
                      >
                        {customer.name}
                      </span>
                      {customer.notes && (
                        <div style={{ fontSize: '12px', color: '#8B949E', fontWeight: 'normal', marginTop: '4px' }}>
                          {customer.notes}
                        </div>
                      )}
                    </td>

                    {/* Phone */}
                    <td style={{ padding: '14px 16px', color: '#E6EDF3', fontSize: '14px' }}>
                      {customer.phone || '—'}
                    </td>

                    {/* Balance */}
                    <td style={{ padding: '14px 16px' }}>
                      {isDebtor ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: '#F85149', fontWeight: 'bold' }}>
                            {formatCurrency(balance)}
                          </span>
                          <span style={{ backgroundColor: 'rgba(248, 81, 73, 0.2)', color: '#F85149', fontSize: '11px', padding: '2px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
                            مدين
                          </span>
                        </div>
                      ) : hasCredit ? (
                        <span style={{ color: '#3FB950', fontWeight: 'bold' }}>
                          باقي له {formatCurrency(Math.abs(balance))}
                        </span>
                      ) : (
                        <span style={{ color: '#3FB950' }}>
                          ✓ مسدد (0.00)
                        </span>
                      )}
                    </td>

                    {/* Credit Limit */}
                    <td style={{ padding: '14px 16px', fontWeight: 'bold', color: creditLimit > 0 && balance > creditLimit ? '#F85149' : '#8B5CF6' }}>
                      {creditLimit > 0 ? formatCurrency(creditLimit) : 'بلا سقف'}
                    </td>

                    {/* Created Date */}
                    <td style={{ padding: '14px 16px', color: '#8B949E', fontSize: '13px' }}>
                      {customer.created || '—'}
                    </td>

                    {/* SMS Action */}
                    <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                      <button
                        onClick={() => handleSms(customer)}
                        title="إرسال SMS بمطالبة الحساب"
                        style={{
                          backgroundColor: 'transparent',
                          color: '#39C5CF',
                          border: '1px solid #39C5CF',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: 'bold'
                        }}
                      >
                        💬 SMS
                      </button>
                    </td>

                    {/* Row Actions (View, Edit, Delete) */}
                    <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                        <button
                          onClick={() => onViewCustomer && onViewCustomer(customer)}
                          title="عرض التفاصيل"
                          style={{
                            backgroundColor: '#21262D',
                            color: '#2D6AE0',
                            border: '1px solid #30363D',
                            borderRadius: '6px',
                            padding: '6px 10px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: 'bold'
                          }}
                        >
                          👁️ عرض
                        </button>

                        <button
                          onClick={() => handleOpenEditModal(customer)}
                          title="تعديل بيانات الزبون"
                          style={{
                            backgroundColor: '#21262D',
                            color: '#D29922',
                            border: '1px solid #30363D',
                            borderRadius: '6px',
                            padding: '6px 10px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: 'bold'
                          }}
                        >
                          ✏️ تعديل
                        </button>

                        <button
                          onClick={() => handleDelete(customer)}
                          title="حذف الزبون"
                          style={{
                            backgroundColor: '#21262D',
                            color: '#F85149',
                            border: '1px solid #30363D',
                            borderRadius: '6px',
                            padding: '6px 10px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: 'bold'
                          }}
                        >
                          🗑️ حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <AddEditCustomerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveModal}
        customer={activeCustomer}
      />
    </div>
  );
};

export default CustomersList;
