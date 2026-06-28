import React, { useState, useEffect } from 'react';

const AddEditCustomerModal = ({
  isOpen,
  onClose,
  onSave,
  customer = null
}) => {
  const isEditing = Boolean(customer && customer.id);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    credit_limit: '',
    balance: '',
    notes: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (customer) {
        setFormData({
          name: customer.name || '',
          phone: customer.phone || '',
          credit_limit: customer.credit_limit !== undefined ? customer.credit_limit : (customer.creditLimit || ''),
          balance: customer.balance !== undefined ? customer.balance : '',
          notes: customer.notes || ''
        });
      } else {
        setFormData({
          name: '',
          phone: '',
          credit_limit: '',
          balance: '',
          notes: ''
        });
      }
      setErrors({});
      setIsSubmitting(false);
    }
  }, [isOpen, customer]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};

    if (!formData.name || formData.name.trim() === '') {
      newErrors.name = 'يرجى إدخال اسم الزبون أو الشركة';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'يجب أن يتكون الاسم من حرفين على الأقل';
    }

    if (!formData.phone || formData.phone.trim() === '') {
      newErrors.phone = 'يرجى إدخال رقم الهاتف';
    } else if (!/^[\d\s\-\+\(\)]{7,15}$/.test(formData.phone.trim())) {
      newErrors.phone = 'رقم الهاتف غير صالح (يجب أن يحتوي على أرقام فقط بين 7 إلى 15 خانة)';
    }

    if (formData.credit_limit !== '' && isNaN(Number(formData.credit_limit))) {
      newErrors.credit_limit = 'يرجى إدخال قيمة رقمية صحيحة لسقف الائتمان';
    } else if (Number(formData.credit_limit) < 0) {
      newErrors.credit_limit = 'سقف الائتمان لا يمكن أن يكون قيمة سالبة';
    }

    if (formData.balance !== '' && isNaN(Number(formData.balance))) {
      newErrors.balance = 'يرجى إدخال رصيد رقمي صحيح';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        credit_limit: formData.credit_limit === '' ? 0 : parseFloat(formData.credit_limit),
        balance: formData.balance === '' ? 0 : parseFloat(formData.balance),
        notes: formData.notes.trim()
      };

      if (onSave) {
        await onSave(payload, isEditing ? customer.id : null);
      }
      onClose();
    } catch (err) {
      setErrors({ submit: err.message || 'حدث خطأ أثناء حفظ البيانات، يرجى المحاولة مجدداً.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: '#161B22',
          border: '1px solid #30363D',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '520px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.3)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '20px 24px',
            backgroundColor: '#1C2128',
            borderBottom: '1px solid #30363D',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '22px' }}>{isEditing ? '✏️' : '👤'}</span>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#E6EDF3' }}>
              {isEditing ? 'تعديل بيانات الزبون' : 'إضافة زبون جديد'}
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: '#8B949E',
              fontSize: '24px',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              lineHeight: 1,
              padding: '4px'
            }}
            title="إغلاق النافذة"
          >
            ×
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {errors.submit && (
            <div style={{ backgroundColor: 'rgba(248, 81, 73, 0.15)', border: '1px solid #F85149', borderRadius: '8px', padding: '12px', color: '#F85149', fontSize: '14px', textAlign: 'center' }}>
              ⚠️ {errors.submit}
            </div>
          )}

          {/* Name Field */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#E6EDF3', display: 'flex', gap: '4px' }}>
              اسم الزبون / الشركة <span style={{ color: '#F85149' }}>*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="مثال: أحمد محمد أو شركة النور"
              disabled={isSubmitting}
              style={{
                backgroundColor: '#0D1117',
                border: `1px solid ${errors.name ? '#F85149' : '#30363D'}`,
                borderRadius: '8px',
                padding: '12px 14px',
                color: '#E6EDF3',
                fontSize: '15px',
                outline: 'none'
              }}
            />
            {errors.name && <span style={{ color: '#F85149', fontSize: '13px' }}>{errors.name}</span>}
          </div>

          {/* Phone Field */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#E6EDF3', display: 'flex', gap: '4px' }}>
              رقم الهاتف <span style={{ color: '#F85149' }}>*</span>
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="مثال: 0591234567"
              disabled={isSubmitting}
              style={{
                backgroundColor: '#0D1117',
                border: `1px solid ${errors.phone ? '#F85149' : '#30363D'}`,
                borderRadius: '8px',
                padding: '12px 14px',
                color: '#E6EDF3',
                fontSize: '15px',
                outline: 'none',
                direction: 'ltr',
                textAlign: 'right'
              }}
            />
            {errors.phone && <span style={{ color: '#F85149', fontSize: '13px' }}>{errors.phone}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {/* Credit Limit Field */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#E6EDF3' }}>
                سقف الائتمان (₪)
              </label>
              <input
                type="number"
                name="credit_limit"
                value={formData.credit_limit}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
                disabled={isSubmitting}
                style={{
                  backgroundColor: '#0D1117',
                  border: `1px solid ${errors.credit_limit ? '#F85149' : '#30363D'}`,
                  borderRadius: '8px',
                  padding: '12px 14px',
                  color: '#8B5CF6',
                  fontWeight: 'bold',
                  fontSize: '15px',
                  outline: 'none'
                }}
              />
              {errors.credit_limit && <span style={{ color: '#F85149', fontSize: '12px' }}>{errors.credit_limit}</span>}
            </div>

            {/* Initial Balance Field */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#E6EDF3' }}>
                الرصيد الافتتاحي (₪)
              </label>
              <input
                type="number"
                name="balance"
                value={formData.balance}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                disabled={isSubmitting || isEditing} // Disable changing opening balance directly during edit if preferred, or allow
                title={isEditing ? 'يتم تعديل الرصيد تلقائياً عبر المعاملات المالية' : 'الرصيد الابتدائي للزبون'}
                style={{
                  backgroundColor: isEditing ? '#1C2128' : '#0D1117',
                  border: `1px solid ${errors.balance ? '#F85149' : '#30363D'}`,
                  borderRadius: '8px',
                  padding: '12px 14px',
                  color: Number(formData.balance) > 0 ? '#F85149' : '#3FB950',
                  fontWeight: 'bold',
                  fontSize: '15px',
                  outline: 'none',
                  cursor: isEditing ? 'not-allowed' : 'text'
                }}
              />
              {errors.balance && <span style={{ color: '#F85149', fontSize: '12px' }}>{errors.balance}</span>}
              {isEditing && <span style={{ fontSize: '11px', color: '#8B949E' }}>تعديل الرصيد يتم عبر السندات المالية</span>}
            </div>
          </div>

          {/* Notes Field */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: 'bold', color: '#E6EDF3' }}>
              ملاحظات إضافية
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="مثال: زبون دائم، تعامل جملة، العنوان..."
              rows="3"
              disabled={isSubmitting}
              style={{
                backgroundColor: '#0D1117',
                border: '1px solid #30363D',
                borderRadius: '8px',
                padding: '12px 14px',
                color: '#E6EDF3',
                fontSize: '14px',
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                flex: 1,
                backgroundColor: '#2D6AE0',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '14px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 6px rgba(45, 106, 224, 0.3)',
                transition: 'opacity 0.2s',
                opacity: isSubmitting ? 0.7 : 1
              }}
            >
              {isSubmitting ? 'جاري الحفظ...' : (isEditing ? '💾 حفظ التعديلات' : '➕ إضافة الزبون')}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                backgroundColor: '#21262D',
                color: '#8B949E',
                border: '1px solid #30363D',
                borderRadius: '8px',
                padding: '14px 20px',
                fontSize: '15px',
                fontWeight: 'bold',
                cursor: isSubmitting ? 'not-allowed' : 'pointer'
              }}
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEditCustomerModal;
