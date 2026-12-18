import React, { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Debug environment variable loading
console.log('🔍 ShippingSettings Environment Check:');
console.log('  VITE_API_BASE_URL from env:', import.meta.env.VITE_API_BASE_URL);
console.log('  Current window origin:', typeof window !== 'undefined' ? window.location.origin : 'N/A');

// Check if API_BASE_URL is undefined or points to frontend
if (!API_BASE_URL) {
  console.error('❌ VITE_API_BASE_URL is undefined! Admin shipping settings will fail.');
  console.error('   Please ensure VITE_API_BASE_URL is set in your deployment environment.');
} else if (typeof window !== 'undefined') {
  const currentOrigin = window.location.origin;
  const apiUrl = new URL(API_BASE_URL, currentOrigin);
  
  // Only warn if the API URL points to the exact same origin (same hostname AND port)
  if (apiUrl.origin === currentOrigin) {
    console.error('❌ VITE_API_BASE_URL points to frontend domain! Admin calls will fail.');
    console.error('   Current API_BASE_URL:', API_BASE_URL);
    console.error('   Frontend origin:', currentOrigin);
    console.error('   Expected format: https://your-backend-domain.com/api');
  } else if (apiUrl.hostname === window.location.hostname && apiUrl.port !== window.location.port) {
    // This is okay for local development (same hostname, different ports)
    console.log('✅ Local development detected: API and frontend on same hostname but different ports');
    console.log('   Frontend:', currentOrigin);
    console.log('   API:', API_BASE_URL);
  }
}

// "£750", "£1,000", "£10.85" — compact money for the bands display
const gbp = (amount) => `£${Number(amount).toLocaleString('en-GB', { maximumFractionDigits: 2 })}`;

const ShippingSettings = ({ onMessage }) => {
  const [shippingMethods, setShippingMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMethod, setEditingMethod] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    estimatedDeliveryDays: { min: 1, max: 3 },
    baseCost: 0,
    criteria: {
      minWeight: 0,
      maxWeight: 50000,
      minOrderValue: 0,
      maxOrderValue: 999999.99,
      supportedCountries: ['GB', 'IE'],
      freeShippingThreshold: null
    },
    pricing: {
      weightRate: 0,
      baseWeight: 1000,
      dimensionalWeightFactor: 5000
    },
    isActive: true,
    displayOrder: 0
  });
  const [errors, setErrors] = useState({});

  const countries = [
    { code: 'GB', name: 'United Kingdom' },
    { code: 'IE', name: 'Ireland' },
    { code: 'US', name: 'United States' },
    { code: 'FR', name: 'France' },
    { code: 'DE', name: 'Germany' },
    { code: 'ES', name: 'Spain' },
    { code: 'IT', name: 'Italy' },
    { code: 'NL', name: 'Netherlands' },
    { code: 'BE', name: 'Belgium' },
    { code: 'CA', name: 'Canada' },
    { code: 'AU', name: 'Australia' }
  ];

  useEffect(() => {
    loadShippingMethods();
  }, []);

  const loadShippingMethods = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      
      const fullUrl = `${API_BASE_URL}/admin/settings/shipping`;
      console.log('🔍 Loading shipping methods from:', fullUrl);
      console.log('🔍 Admin token present:', !!token);
      
      const response = await fetch(fullUrl, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('🔍 Response status:', response.status);
      console.log('🔍 Response content-type:', response.headers.get('content-type'));
      console.log('🔍 Response URL:', response.url);

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch (jsonError) {
          // If JSON parsing fails, check if we got HTML instead
          const responseText = await response.text();
          if (responseText.trim().startsWith('<')) {
            errorMessage = 'Server returned HTML instead of JSON - check API URL configuration';
            console.error('❌ Admin API returning HTML:', responseText.substring(0, 200));
          }
        }
        throw new Error(errorMessage);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const responseText = await response.text();
        console.error('❌ Admin API Content Type Mismatch:');
        console.error('  Expected: application/json');
        console.error('  Received:', contentType);
        console.error('  Response URL:', response.url);
        console.error('  Response Body:', responseText.substring(0, 500));
        throw new Error(`Server returned invalid response format. Expected JSON but got: ${contentType || 'no content-type'}`);
      }

      const data = await response.json();
      console.log('🔍 Shipping methods loaded:', data.data?.shippingMethods?.length || 0, 'methods');
      
      if (data.success) {
        setShippingMethods(data.data.shippingMethods || []);
      } else {
        throw new Error(data.error || 'Failed to load shipping methods');
      }
    } catch (error) {
      console.error('Load shipping methods error:', error);
      onMessage(`Failed to load shipping methods: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const openModal = (method = null) => {
    if (method) {
      setEditingMethod(method);
      setFormData({
        name: method.name || '',
        code: method.code || '',
        description: method.description || '',
        estimatedDeliveryDays: method.estimatedDeliveryDays || { min: 1, max: 3 },
        baseCost: method.baseCost || 0,
        criteria: method.criteria || {
          minWeight: 0,
          maxWeight: 50000,
          minOrderValue: 0,
          maxOrderValue: 999999.99,
          supportedCountries: ['GB', 'IE']
        },
        pricing: method.pricing || {
          weightRate: 0,
          baseWeight: 1000,
          dimensionalWeightFactor: 5000
        },
        isActive: method.isActive !== undefined ? method.isActive : true,
        displayOrder: method.displayOrder || 0
      });
    } else {
      setEditingMethod(null);
      setFormData({
        name: '',
        code: '',
        description: '',
        estimatedDeliveryDays: { min: 1, max: 3 },
        baseCost: 0,
        criteria: {
          minWeight: 0,
          maxWeight: 50000,
          minOrderValue: 0,
          maxOrderValue: 999999.99,
          supportedCountries: ['GB', 'IE']
        },
        pricing: {
          weightRate: 0,
          baseWeight: 1000,
          dimensionalWeightFactor: 5000
        },
        isActive: true,
        displayOrder: 0
      });
    }
    setErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingMethod(null);
    setFormData({});
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.code.trim()) {
      newErrors.code = 'Code is required';
    } else if (!/^[A-Z0-9_]+$/.test(formData.code)) {
      newErrors.code = 'Code must contain only uppercase letters, numbers, and underscores';
    }

    if (formData.baseCost < 0) {
      newErrors.baseCost = 'Base cost cannot be negative';
    }

    if (formData.estimatedDeliveryDays.min < 1) {
      newErrors.deliveryMin = 'Minimum delivery days must be at least 1';
    }

    if (formData.estimatedDeliveryDays.max < formData.estimatedDeliveryDays.min) {
      newErrors.deliveryMax = 'Maximum delivery days must be greater than or equal to minimum';
    }

    if (formData.criteria.supportedCountries.length === 0) {
      newErrors.countries = 'At least one supported country is required';
    }

    // Order-value bands must ascend by "up to" (the backend enforces this too)
    const bands = formData.pricing?.valueBands || [];
    if (bands.some((band) => !(band.upTo > 0) || band.cost < 0)) {
      newErrors.valueBands = 'Each band needs an "up to" above zero and a cost of zero or more';
    } else if (bands.some((band, i) => i > 0 && !(band.upTo > bands[i - 1].upTo))) {
      newErrors.valueBands = 'Bands must be in ascending order by "up to"';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      onMessage('Please fix the validation errors', 'error');
      return;
    }

    try {
      const token = localStorage.getItem('adminToken');
      const url = editingMethod 
        ? `${API_BASE_URL}/admin/settings/shipping/${editingMethod._id}`
        : `${API_BASE_URL}/admin/settings/shipping`;
      console.log('🔍 Saving shipping method to:', url);
      const method = editingMethod ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to save shipping method');
      }

      const data = await response.json();
      if (data.success) {
        onMessage(`Shipping method ${editingMethod ? 'updated' : 'created'} successfully`);
        closeModal();
        loadShippingMethods();
      } else {
        throw new Error(data.error || 'Failed to save shipping method');
      }
    } catch (error) {
      console.error('Save shipping method error:', error);
      onMessage(error.message || 'Failed to save shipping method', 'error');
    }
  };

  const handleDelete = async (methodId) => {
    if (!window.confirm('Are you sure you want to deactivate this shipping method?')) {
      return;
    }

    try {
      const token = localStorage.getItem('adminToken');
      
      const fullUrl = `${API_BASE_URL}/admin/settings/shipping/${methodId}`;
      console.log('🔍 Deleting shipping method from:', fullUrl);
      
      const response = await fetch(fullUrl, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete shipping method');
      }

      const data = await response.json();
      if (data.success) {
        onMessage('Shipping method deactivated successfully');
        loadShippingMethods();
      } else {
        throw new Error(data.error || 'Failed to delete shipping method');
      }
    } catch (error) {
      console.error('Delete shipping method error:', error);
      onMessage(error.message || 'Failed to delete shipping method', 'error');
    }
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  // Order-value bands live in formData.pricing.valueBands (sent as part of the
  // pricing object, so weightRate etc. survive the round-trip)
  const valueBands = formData.pricing?.valueBands || [];
  const setBands = (valueBands) =>
    setFormData(prev => ({ ...prev, pricing: { ...prev.pricing, valueBands } }));
  const updateBand = (index, field, value) =>
    setBands(valueBands.map((band, i) => (i === index ? { ...band, [field]: value } : band)));
  const addBand = () => setBands([...valueBands, { upTo: 0, cost: 0 }]);
  const removeBand = (index) => setBands(valueBands.filter((_, i) => i !== index));

  const handleCountryToggle = (countryCode) => {
    const currentCountries = formData.criteria.supportedCountries || [];
    const newCountries = currentCountries.includes(countryCode)
      ? currentCountries.filter(c => c !== countryCode)
      : [...currentCountries, countryCode];
    
    handleInputChange('criteria.supportedCountries', newCountries);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading shipping methods...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Shipping Methods</h3>
        <button
          onClick={() => openModal()}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Shipping Method
        </button>
      </div>

      {/* Shipping Methods Table */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Base Cost
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Delivery Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {shippingMethods.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    No shipping methods found. Create your first shipping method to get started.
                  </td>
                </tr>
              ) : (
                shippingMethods.map((method) => (
                  <tr key={method._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{method.name}</div>
                        {method.description && (
                          <div className="text-sm text-gray-500">{method.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {method.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {method.pricing?.valueBands?.length ? (
                        // priced by order value: the bands are the price, baseCost is unused
                        <div>
                          <div className="text-gray-500">By order value</div>
                          {method.pricing.valueBands.map((band) => (
                            <div key={band.upTo}>Up to {gbp(band.upTo)}: {gbp(band.cost)}</div>
                          ))}
                        </div>
                      ) : (
                        `£${method.baseCost.toFixed(2)}`
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {method.formattedDelivery || `${method.estimatedDeliveryDays.min}-${method.estimatedDeliveryDays.max} days`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        method.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {method.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => openModal(method)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Edit
                      </button>
                      {method.isActive && (
                        <button
                          onClick={() => handleDelete(method._id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {editingMethod ? 'Edit Shipping Method' : 'Add Shipping Method'}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.name ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="Standard Delivery"
                    />
                    {errors.name && (
                      <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Code *
                    </label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => handleInputChange('code', e.target.value.toUpperCase())}
                      className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.code ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="STANDARD"
                    />
                    {errors.code && (
                      <p className="mt-1 text-sm text-red-600">{errors.code}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Standard delivery for most items"
                  />
                </div>

                {/* Pricing and Delivery */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Base Cost (£) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.baseCost}
                      onChange={(e) => handleInputChange('baseCost', parseFloat(e.target.value) || 0)}
                      className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.baseCost ? 'border-red-300' : 'border-gray-300'
                      }`}
                    />
                    {errors.baseCost && (
                      <p className="mt-1 text-sm text-red-600">{errors.baseCost}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Min Delivery Days *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.estimatedDeliveryDays.min}
                      onChange={(e) => handleInputChange('estimatedDeliveryDays.min', parseInt(e.target.value) || 1)}
                      className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.deliveryMin ? 'border-red-300' : 'border-gray-300'
                      }`}
                    />
                    {errors.deliveryMin && (
                      <p className="mt-1 text-sm text-red-600">{errors.deliveryMin}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Max Delivery Days *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.estimatedDeliveryDays.max}
                      onChange={(e) => handleInputChange('estimatedDeliveryDays.max', parseInt(e.target.value) || 1)}
                      className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.deliveryMax ? 'border-red-300' : 'border-gray-300'
                      }`}
                    />
                    {errors.deliveryMax && (
                      <p className="mt-1 text-sm text-red-600">{errors.deliveryMax}</p>
                    )}
                  </div>
                </div>

                {/* Order-value bands (optional) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Order-value bands (£, optional)
                  </label>
                  <p className="text-xs text-gray-500 mb-2">
                    When set, the customer&rsquo;s order value picks the band and that price is the whole
                    shipping charge &mdash; the base cost above is not used. The last band also covers any value above it.
                  </p>
                  {valueBands.map((band, index) => (
                    <div key={index} className="flex items-center gap-2 mb-2">
                      <span className="text-sm text-gray-500 w-14">Band {index + 1}</span>
                      <input
                        type="number"
                        min="0"
                        aria-label={`Band ${index + 1} up to (£)`}
                        value={band.upTo}
                        onChange={(e) => updateBand(index, 'upTo', parseFloat(e.target.value) || 0)}
                        className="w-32 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-500">and under</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        aria-label={`Band ${index + 1} cost (£)`}
                        value={band.cost}
                        onChange={(e) => updateBand(index, 'cost', parseFloat(e.target.value) || 0)}
                        className="w-32 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => removeBand(index)}
                        className="text-red-600 hover:text-red-900 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  {errors.valueBands && (
                    <p className="mt-1 text-sm text-red-600">{errors.valueBands}</p>
                  )}
                  <button
                    type="button"
                    onClick={addBand}
                    className="text-blue-600 hover:text-blue-900 text-sm"
                  >
                    Add band
                  </button>
                </div>

                {/* Supported Countries */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Supported Countries *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-40 overflow-y-auto border border-gray-300 rounded-md p-3">
                    {countries.map(country => (
                      <label key={country.code} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={formData.criteria.supportedCountries.includes(country.code)}
                          onChange={() => handleCountryToggle(country.code)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="ml-2 text-sm text-gray-700">{country.name}</span>
                      </label>
                    ))}
                  </div>
                  {errors.countries && (
                    <p className="mt-1 text-sm text-red-600">{errors.countries}</p>
                  )}
                </div>


                {/* Status and Display Order */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => handleInputChange('isActive', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Active
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.displayOrder}
                      onChange={(e) => handleInputChange('displayOrder', parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    {editingMethod ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShippingSettings;