import ShippingMethod from '../models/ShippingMethod.js';
import Product from '../models/Product.js';
import mongoose from 'mongoose';

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

const variationPrice = (variation) => variation.salePrice ?? variation.price;

// Build the cart data the rate calculation needs: the product's weight and the
// price of the SELECTED variation. Prices and stock live on variations[] (the
// Product has no top-level price), so a request that omits variationId is
// priced at the cheapest in-stock variation. Throws a 400 for unknown products,
// unknown variations or insufficient stock.
const buildCartData = async (cartItems) => {
  const productIds = cartItems.map(item => item.productId);
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true
  });

  if (products.length !== productIds.length) {
    throw badRequest('One or more products not found or inactive');
  }

  const productMap = new Map();
  products.forEach(product => {
    productMap.set(product._id.toString(), product);
  });

  const cartData = {
    items: [],
    totalValue: 0
  };

  for (const cartItem of cartItems) {
    const product = productMap.get(cartItem.productId);
    if (!product) {
      throw badRequest(`Product ${cartItem.productId} not found`);
    }

    const variations = product.variations || [];
    let variation;
    let available;
    if (cartItem.variationId) {
      variation = variations.find(
        v => v._id?.toString() === String(cartItem.variationId) || v.sku === cartItem.variationId
      );
      if (!variation) {
        throw badRequest(`Variation ${cartItem.variationId} not found for product ${product.name}`);
      }
      available = variation.stockQuantity;
    } else if (variations.length > 0) {
      const inStock = variations.filter(
        v => v.stockStatus !== 'out_of_stock' && (v.stockQuantity ?? 0) >= cartItem.quantity
      );
      const pool = inStock.length > 0 ? inStock : variations;
      variation = pool.reduce((cheapest, v) => (variationPrice(v) < variationPrice(cheapest) ? v : cheapest));
      available = variation.stockQuantity;
    } else {
      available = product.stockQuantity;
    }

    if (available !== undefined && available !== null && available < cartItem.quantity) {
      throw badRequest(`Insufficient stock for product ${product.name}. Available: ${available}, Requested: ${cartItem.quantity}`);
    }

    const unitPrice = variation ? variationPrice(variation) : (product.price ?? 0);
    const itemData = {
      productId: product._id,
      variationId: variation ? variation._id : undefined,
      name: product.name,
      quantity: cartItem.quantity,
      unitPrice,
      totalPrice: unitPrice * cartItem.quantity,
      weight: product.weight || 100, // Default 100g if no weight specified
      dimensions: product.dimensions || { length: 10, width: 10, height: 5 } // Default dimensions in cm
    };

    cartData.items.push(itemData);
    cartData.totalValue += itemData.totalPrice;
  }

  // Round total value to 2 decimal places
  cartData.totalValue = Math.round(cartData.totalValue * 100) / 100;
  return cartData;
};

// Calculate shipping rates for cart and address
export const calculateShippingRates = async (req, res) => {
  try {
    const { cartItems, shippingAddress } = req.body;

    // Input validation
    if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cart items are required and must be a non-empty array'
      });
    }

    if (!shippingAddress || !shippingAddress.country) {
      return res.status(400).json({
        success: false,
        error: 'Shipping address with country is required'
      });
    }

    // Validate cart items structure
    for (const item of cartItems) {
      if (!item.productId || !item.quantity || item.quantity < 1) {
        return res.status(400).json({
          success: false,
          error: 'Each cart item must have productId and quantity >= 1'
        });
      }

      if (!mongoose.Types.ObjectId.isValid(item.productId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid product ID format'
        });
      }
    }

    // Handle backward compatibility - convert country names to codes
    const countryNameToCode = {
      'United Kingdom': 'GB',
      'United States': 'US',
      'Canada': 'CA',
      'Australia': 'AU',
      'New Zealand': 'NZ',
      'Ireland': 'IE',
      'Germany': 'DE',
      'France': 'FR',
      'Spain': 'ES',
      'Italy': 'IT',
      'Netherlands': 'NL',
      'Belgium': 'BE',
      'Switzerland': 'CH',
      'Austria': 'AT',
      'Sweden': 'SE',
      'Norway': 'NO',
      'Denmark': 'DK',
      'Finland': 'FI',
      'Poland': 'PL',
      'Portugal': 'PT',
      'Czech Republic': 'CZ',
      'Hungary': 'HU',
      'Romania': 'RO',
      'Bulgaria': 'BG',
      'Greece': 'GR',
      'Japan': 'JP',
      'Singapore': 'SG',
      'Hong Kong': 'HK',
      'India': 'IN',
      'Brazil': 'BR',
      'Mexico': 'MX',
      'Argentina': 'AR',
      'Israel': 'IL',
      'United Arab Emirates': 'AE',
      'South Africa': 'ZA'
    };

    // Convert country name to code if needed
    if (countryNameToCode[shippingAddress.country]) {
      shippingAddress.country = countryNameToCode[shippingAddress.country];
    }

    // Validate country code
    if (!/^[A-Z]{2}$/.test(shippingAddress.country)) {
      return res.status(400).json({
        success: false,
        error: 'Country must be a valid ISO 3166-1 alpha-2 code (e.g., GB, IE)'
      });
    }

    // Weights and (variation) prices for the calculation
    const cartData = await buildCartData(cartItems);

    // Calculate shipping rates
    const availableRates = await ShippingMethod.calculateRatesForCart(cartData, shippingAddress);

    // If no shipping methods are available
    if (availableRates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No shipping methods available for the selected address and cart contents'
      });
    }

    res.json({
      success: true,
      data: {
        shippingRates: availableRates,
        cartSummary: {
          totalItems: cartData.items.reduce((sum, item) => sum + item.quantity, 0),
          totalWeight: cartData.items.reduce((sum, item) => sum + (item.weight * item.quantity), 0),
          totalValue: cartData.totalValue,
          itemCount: cartData.items.length
        },
        shippingAddress: {
          country: shippingAddress.country,
          stateProvince: shippingAddress.stateProvince,
          city: shippingAddress.city,
          postalCode: shippingAddress.postalCode
        }
      }
    });

  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ success: false, error: error.message });
    }
    console.error('Calculate shipping rates error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error occurred while calculating shipping rates'
    });
  }
};

// Get all available shipping methods (for admin reference)
export const getShippingMethods = async (req, res) => {
  try {
    const methods = await ShippingMethod.getActiveShippingMethods();
    
    res.json({
      success: true,
      data: {
        shippingMethods: methods.map(method => ({
          id: method._id,
          code: method.code,
          name: method.name,
          description: method.description,
          estimatedDelivery: method.formattedDelivery,
          baseCost: method.baseCost,
          criteria: method.criteria,
          isActive: method.isActive
        }))
      }
    });

  } catch (error) {
    console.error('Get shipping methods error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error occurred while fetching shipping methods'
    });
  }
};

// Validate a specific shipping method for cart (used during checkout)
export const validateShippingMethod = async (req, res) => {
  try {
    const { methodId, cartItems, shippingAddress } = req.body;

    // Input validation
    if (!methodId || !mongoose.Types.ObjectId.isValid(methodId)) {
      return res.status(400).json({
        success: false,
        error: 'Valid shipping method ID is required'
      });
    }

    if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cart items are required'
      });
    }

    if (!shippingAddress || !shippingAddress.country) {
      return res.status(400).json({
        success: false,
        error: 'Shipping address is required'
      });
    }

    // Find the shipping method
    const shippingMethod = await ShippingMethod.findOne({ 
      _id: methodId, 
      isActive: true 
    });

    if (!shippingMethod) {
      return res.status(404).json({
        success: false,
        error: 'Shipping method not found or inactive'
      });
    }

    // Calculate rates for validation with the cart's real goods value
    const cartData = await buildCartData(cartItems);
    const availableRates = await ShippingMethod.calculateRatesForCart(cartData, shippingAddress);

    // Check if the requested method is in the available rates
    const selectedRate = availableRates.find(rate => rate.id.toString() === methodId);

    if (!selectedRate) {
      return res.status(400).json({
        success: false,
        error: 'Selected shipping method is not available for this cart and address'
      });
    }

    res.json({
      success: true,
      data: {
        shippingMethod: selectedRate,
        isValid: true
      }
    });

  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ success: false, error: error.message });
    }
    console.error('Validate shipping method error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error occurred while validating shipping method'
    });
  }
};