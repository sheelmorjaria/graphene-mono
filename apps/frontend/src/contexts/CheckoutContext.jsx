import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getUserAddresses } from '../services/addressService';
import { calculateShippingRates } from '../services/shippingService';
import { useAuth } from './AuthContext';
import { useCart } from './CartContext';

export const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');

export const CheckoutContext = createContext();

export const useCheckout = () => {
  const context = useContext(CheckoutContext);
  if (!context) {
    throw new Error('useCheckout must be used within a CheckoutProvider');
  }
  return context;
};

export const CheckoutProvider = ({ children }) => {
  const [checkoutState, setCheckoutState] = useState({
    step: 'payment', // payment, review
    deliveryAddress: null,
    shippingAddress: null,
    billingAddress: null,
    useSameAsShipping: true,
    shippingMethod: null,
    shippingCost: 0,
    paymentMethod: null,
    orderNotes: ''
  });

  // Guest checkout: receipt/contact email for customers without an account
  const [guestEmail, setGuestEmailState] = useState('');
  
  const [paymentState, setPaymentState] = useState({
    isProcessing: false,
    error: null,
    paymentData: null
  });
  
  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressesError, setAddressesError] = useState('');
  
  const [shippingRates, setShippingRates] = useState([]);
  const [shippingRatesLoading, setShippingRatesLoading] = useState(false);
  const [shippingRatesError, setShippingRatesError] = useState('');
  
  const { isAuthenticated } = useAuth();
  const { cart } = useCart();

  const loadAddresses = useCallback(async () => {
    try {
      setAddressesLoading(true);
      setAddressesError('');
      const response = await getUserAddresses();
      setAddresses(response.data.addresses || []);
      
      // Auto-select default address if available
      const defaultAddress = response.data.addresses?.find(addr => addr.isDefault);
      if (defaultAddress && !checkoutState.shippingAddress) {
        setCheckoutState(prev => ({
          ...prev,
          deliveryAddress: defaultAddress, // Keep for backward compatibility
          shippingAddress: defaultAddress
        }));
      }
    } catch (err) {
      setAddressesError(err.message || 'Failed to load addresses');
    } finally {
      setAddressesLoading(false);
    }
    // Deps intentionally empty: load addresses once when authenticated.
    // Listing checkoutState.shippingAddress/deliveryAddress here would recreate
    // this callback after the auto-select below (which sets them) and retrigger
    // the effect, causing a duplicate getUserAddresses call on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load addresses when component mounts and user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadAddresses();
    }
  }, [isAuthenticated, loadAddresses]);

  const setDeliveryAddress = (address) => {
    setCheckoutState(prev => ({
      ...prev,
      deliveryAddress: address,
      shippingAddress: address // Keep both for backward compatibility
    }));
  };

  const setGuestEmail = (email) => {
    setGuestEmailState((email || '').trim().toLowerCase());
  };

  const setShippingAddress = (address) => {
    setCheckoutState(prev => ({
      ...prev,
      deliveryAddress: address, // Keep for backward compatibility
      shippingAddress: address
    }));
  };

  const setBillingAddress = (address) => {
    setCheckoutState(prev => ({
      ...prev,
      billingAddress: address
    }));
  };

  const setUseSameAsShipping = (useSame) => {
    setCheckoutState(prev => ({
      ...prev,
      useSameAsShipping: useSame,
      billingAddress: useSame ? prev.shippingAddress : prev.billingAddress
    }));
  };

  const setPaymentMethod = (paymentMethod) => {
    setCheckoutState(prev => ({
      ...prev,
      paymentMethod
    }));
  };

  const setOrderNotes = (notes) => {
    setCheckoutState(prev => ({
      ...prev,
      orderNotes: notes
    }));
  };

  const goToStep = (step) => {
    setCheckoutState(prev => ({
      ...prev,
      step
    }));
  };

  const nextStep = () => {
    const steps = ['payment', 'review'];
    const currentIndex = steps.indexOf(checkoutState.step);
    if (currentIndex < steps.length - 1) {
      goToStep(steps[currentIndex + 1]);
    }
  };

  const prevStep = () => {
    const steps = ['payment', 'review'];
    const currentIndex = steps.indexOf(checkoutState.step);
    if (currentIndex > 0) {
      goToStep(steps[currentIndex - 1]);
    }
  };

  const resetCheckout = () => {
    setCheckoutState({
      step: 'payment',
      deliveryAddress: null,
      shippingAddress: null,
      billingAddress: null,
      useSameAsShipping: true,
      shippingMethod: null,
      shippingCost: 0,
      paymentMethod: null,
      orderNotes: ''
    });
    setGuestEmailState('');
    setPaymentState({
      isProcessing: false,
      error: null,
      paymentData: null
    });
    setShippingRates([]);
  };

  const setShippingMethod = (method) => {
    setCheckoutState(prev => ({
      ...prev,
      shippingMethod: method,
      shippingCost: method ? method.cost : 0
    }));
  };

  const refreshAddresses = () => {
    loadAddresses();
  };

  // Load shipping rates when shipping address or cart changes
  const loadShippingRates = useCallback(async (address = checkoutState.shippingAddress) => {
    if (!address || !cart.items || cart.items.length === 0) {
      setShippingRates([]);
      return;
    }

    try {
      setShippingRatesLoading(true);
      setShippingRatesError('');
      
      // Prepare cart items for shipping calculation. Prices live on variations,
      // so each item's variationId must go along: the server prices the cart
      // (and so the UK order-value band) from that variation.
      const cartItems = cart.items.map(item => ({
        productId: item.productId,
        variationId: item.variationId || undefined,
        quantity: item.quantity
      }));

      const response = await calculateShippingRates(cartItems, address);
      setShippingRates(response.data.shippingRates || []);
      
      // If current shipping method is no longer available, clear it
      if (checkoutState.shippingMethod) {
        const isStillAvailable = response.data.shippingRates.find(
          rate => rate.id === checkoutState.shippingMethod.id
        );
        if (!isStillAvailable) {
          setShippingMethod(null);
        }
      }
    } catch (err) {
      setShippingRatesError(err.message || 'Failed to load shipping rates');
      setShippingRates([]);
    } finally {
      setShippingRatesLoading(false);
    }
  }, [checkoutState.shippingAddress, cart.items, checkoutState.shippingMethod]);

  // Effect to load shipping rates when shipping address or cart changes
  useEffect(() => {
    if (checkoutState.shippingAddress && cart.items.length > 0) {
      loadShippingRates();
    }
  }, [checkoutState.shippingAddress, cart.items.length, loadShippingRates]);

  const refreshShippingRates = () => {
    loadShippingRates();
  };

  const contextValue = {
    // State
    checkoutState,
    paymentState,
    addresses,
    addressesLoading,
    addressesError,
    shippingRates,
    shippingRatesLoading,
    shippingRatesError,
    
    // Actions
    setDeliveryAddress,
    setShippingAddress,
    setBillingAddress,
    setUseSameAsShipping,
    setShippingMethod,
    setPaymentMethod,
    setPaymentState,
    setOrderNotes,
    setGuestEmail,
    goToStep,
    nextStep,
    prevStep,
    resetCheckout,
    refreshAddresses,
    refreshShippingRates,

    // Guest checkout
    guestEmail,
    isGuestCheckout: !isAuthenticated,

    // Computed values — guests must also provide a valid receipt email
    canProceedToReview: !!checkoutState.shippingAddress && !!checkoutState.shippingMethod &&
      !!checkoutState.paymentMethod && (checkoutState.useSameAsShipping || !!checkoutState.billingAddress) &&
      (isAuthenticated || isValidEmail(guestEmail)),
    isPaymentStep: checkoutState.step === 'payment',
    isReviewStep: checkoutState.step === 'review',
    
    // Order totals and summary
    subtotal: parseFloat(cart.totalAmount || 0),
    shippingCost: parseFloat(checkoutState.shippingCost || 0),
    orderTotal: parseFloat(cart.totalAmount || 0) + parseFloat(checkoutState.shippingCost || 0),
    orderSummary: {
      cartTotal: parseFloat(cart.totalAmount || 0),
      shippingCost: parseFloat(checkoutState.shippingCost || 0),
      orderTotal: parseFloat(cart.totalAmount || 0) + parseFloat(checkoutState.shippingCost || 0),
      currency: 'GBP',
      items: cart.items || [],
      shippingMethod: checkoutState.shippingMethod,
      shippingAddress: checkoutState.shippingAddress,
      billingAddress: checkoutState.useSameAsShipping ? checkoutState.shippingAddress : checkoutState.billingAddress,
      deliveryAddress: checkoutState.shippingAddress // Keep for backward compatibility
    },
    
    // Convenience accessors  
    deliveryAddress: checkoutState.shippingAddress, // Keep for backward compatibility
    shippingAddress: checkoutState.shippingAddress,
    billingAddress: checkoutState.useSameAsShipping ? checkoutState.shippingAddress : checkoutState.billingAddress,
    useSameAsShipping: checkoutState.useSameAsShipping,
    shippingMethod: checkoutState.shippingMethod,
    paymentMethod: checkoutState.paymentMethod,
    orderNotes: checkoutState.orderNotes
  };

  return (
    <CheckoutContext.Provider value={contextValue}>
      {children}
    </CheckoutContext.Provider>
  );
};