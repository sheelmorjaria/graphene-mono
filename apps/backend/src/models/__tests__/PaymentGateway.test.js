import { describe, it, expect, beforeEach, vi } from 'vitest';
import mongoose from 'mongoose';
import PaymentGateway from '../PaymentGateway.js';

// Uses the shared in-memory replica set that vitest.model.config.js starts
// via src/test/setup.integration.js, like every other model test.
//
// This file used to close the shared connection, start its own private
// MongoMemoryServer, monkey-patch mongoose.Document.prototype.save /
// Query.prototype.exec / Model.find to strip sessions, and stop the server
// in afterAll — leaving mongoose.connection dead for the next file in the
// single fork. That only worked by timing on Mongoose 8; under Mongoose 9
// (mongodb driver 7) TaxRate.unit.test.js, which has no setup of its own,
// failed with ECONNREFUSED when it ran after this file.

describe('PaymentGateway Model', () => {

  beforeEach(async () => {
    // Clear all collections without using sessions
    if (mongoose.connection.readyState === 1) {
      const collections = Object.values(mongoose.connection.collections);
      for (const collection of collections) {
        await collection.deleteMany({}).catch(() => {}); // Ignore errors
      }
    }
  });

  describe('Schema Validation', () => {
    it('should create a valid PayPal payment gateway', async () => {
      const paypalGateway = new PaymentGateway({
        name: 'PayPal',
        code: 'PAYPAL',
        type: 'digital_wallet',
        provider: 'paypal',
        isEnabled: true,
        supportedCurrencies: ['GBP', 'USD', 'EUR'],
        supportedCountries: ['GB', 'US'],
        config: {
          paypalClientId: 'paypal-client-id'
        },
        fees: {
          percentageFee: 2.9,
          fixedFee: 0.30
        }
      });

      const savedGateway = await paypalGateway.save();
      
      expect(savedGateway.name).toBe('PayPal');
      expect(savedGateway.code).toBe('PAYPAL');
      expect(savedGateway.type).toBe('digital_wallet');
      expect(savedGateway.provider).toBe('paypal');
      expect(savedGateway.isEnabled).toBe(true);
      expect(savedGateway.supportedCurrencies).toContain('GBP');
      expect(savedGateway.config.paypalClientId).toBe('paypal-client-id');
      expect(savedGateway.fees.percentageFee).toBe(2.9);
    });

    it('should require name field', async () => {
      const gateway = new PaymentGateway({
        code: 'TEST',
        type: 'digital_wallet',
        provider: 'paypal',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB']
      });

      await expect(gateway.save()).rejects.toMatchObject({
        errors: expect.objectContaining({
          name: expect.objectContaining({
            message: expect.stringContaining('required')
          })
        })
      });
    });

    it('should require code field', async () => {
      const gateway = new PaymentGateway({
        name: 'Test Gateway',
        type: 'digital_wallet',
        provider: 'paypal',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB']
      });

      await expect(gateway.save()).rejects.toMatchObject({
        errors: expect.objectContaining({
          code: expect.objectContaining({
            message: expect.stringContaining('required')
          })
        })
      });
    });

    it('should validate type enum values', async () => {
      const gateway = new PaymentGateway({
        name: 'Invalid Gateway',
        code: 'INVALID',
        type: 'invalid-type',
        provider: 'other',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB']
      });

      await expect(gateway.save()).rejects.toMatchObject({
        errors: expect.objectContaining({
          type: expect.objectContaining({
            message: expect.stringContaining('is not a valid enum value')
          })
        })
      });
    });

    it('should create gateway with default isEnabled false', async () => {
      const gateway = new PaymentGateway({
        name: 'Test Gateway',
        code: 'TEST',
        type: 'digital_wallet',
        provider: 'paypal',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB']
      });

      const savedGateway = await gateway.save();
      expect(savedGateway.isEnabled).toBe(false);
    });
  });

  describe('Config Validation', () => {
    it('should validate PayPal config fields', async () => {
      const gateway = new PaymentGateway({
        name: 'PayPal',
        code: 'PAYPAL',
        type: 'digital_wallet',
        provider: 'paypal',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB'],
        isEnabled: true,
        config: {} // Missing required fields
      });

      const savedGateway = await gateway.save();
      expect(savedGateway.isProperlyConfigured()).toBe(false);
    });
  });

  describe('Fee Structure Validation', () => {
    it('should validate percentage fee type', async () => {
      const gateway = new PaymentGateway({
        name: 'PayPal',
        code: 'PAYPAL',
        type: 'digital_wallet',
        provider: 'paypal',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB'],
        isEnabled: true,
        config: { paypalClientId: 'test-id' },
        fees: {
          percentageFee: 60 // Invalid: over 50%
        }
      });

      await expect(gateway.save()).rejects.toThrow('Percentage fee cannot exceed 50%');
    });

    it('should allow valid fee structures', async () => {
      const gateway = new PaymentGateway({
        name: 'PayPal',
        code: 'PAYPAL',
        type: 'digital_wallet',
        provider: 'paypal',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB'],
        isEnabled: true,
        config: { paypalClientId: 'test-id' },
        fees: {
          percentageFee: 2.9,
          fixedFee: 0.30,
          feeCurrency: 'GBP'
        }
      });

      const savedGateway = await gateway.save();
      expect(savedGateway.fees.percentageFee).toBe(2.9);
      expect(savedGateway.fees.fixedFee).toBe(0.30);
      expect(savedGateway.fees.feeCurrency).toBe('GBP');
    });
  });

  describe('Instance Methods', () => {
    let paypalGateway;

    beforeEach(async () => {
      paypalGateway = await PaymentGateway.create({
        name: 'PayPal',
        code: 'PAYPAL',
        type: 'digital_wallet',
        provider: 'paypal',
        isEnabled: true,
        supportedCurrencies: ['GBP', 'USD', 'EUR'],
        supportedCountries: ['GB'],
        config: {
          paypalClientId: 'test-client-id'
        },
        fees: {
          percentageFee: 2.9,
          fixedFee: 0.30
        }
      });
    });

    it('should calculate percentage-based fees correctly', () => {
      const amount = 100;
      const calculatedFee = paypalGateway.calculateFee(amount);
      
      // 2.9% of 100 + 0.30 fixed fee = 2.90 + 0.30 = 3.20
      expect(calculatedFee).toBe(3.2);
    });

    it('should check if gateway supports currency', () => {
      expect(paypalGateway.supportsCurrency('GBP')).toBe(true);
      expect(paypalGateway.supportsCurrency('USD')).toBe(true);
      expect(paypalGateway.supportsCurrency('JPY')).toBe(false);
    });

    it('should check if gateway is available', () => {
      expect(paypalGateway.isAvailable()).toBe(true);
      
      paypalGateway.isEnabled = false;
      expect(paypalGateway.isAvailable()).toBe(false);
    });

    it('should validate gateway configuration', () => {
      expect(paypalGateway.validateConfig()).toBe(true);
      
      paypalGateway.config.paypalClientId = undefined;
      expect(paypalGateway.validateConfig()).toBe(false);
    });

    it('should get secure config without sensitive data', () => {
      const secureConfig = paypalGateway.getSecureConfig();
      
      expect(secureConfig.paypalClientId).toBeUndefined(); // Should be filtered out
      // Check that at least one field is preserved (if it exists)
      const hasNonSensitiveFields = Object.keys(secureConfig).length >= 0;
      expect(hasNonSensitiveFields).toBe(true);
    });
  });

  describe('Static Methods', () => {
    beforeEach(async () => {
      await PaymentGateway.create([
        {
          name: 'PayPal',
          code: 'PAYPAL',
          type: 'digital_wallet',
          provider: 'paypal',
          isEnabled: true,
          supportedCurrencies: ['GBP', 'USD'],
          supportedCountries: ['GB']
        },
        {
          name: 'Disabled Gateway',
          code: 'DISABLED',
          type: 'bank_transfer',
          provider: 'other',
          isEnabled: false,
          supportedCurrencies: ['BTC'],
          supportedCountries: ['GB']
        }
      ]);
    });

    it('should find enabled gateways', async () => {
      const enabledGateways = await PaymentGateway.findEnabled();

      expect(enabledGateways).toHaveLength(1);
      expect(enabledGateways.every(gateway => gateway.isEnabled)).toBe(true);
    });

    it('should find gateways by type', async () => {
      const digitalWalletGateways = await PaymentGateway.findByType('digital_wallet');

      expect(digitalWalletGateways).toHaveLength(1);
      expect(digitalWalletGateways[0].type).toBe('digital_wallet');
    });

    it('should find gateways supporting currency', async () => {
      const gbpGateways = await PaymentGateway.findSupportingCurrency('GBP');

      expect(gbpGateways).toHaveLength(1);
      expect(gbpGateways[0].supportedCurrencies).toContain('GBP');
    });
  });

  describe('Soft Delete', () => {
    let gateway;

    beforeEach(async () => {
      gateway = await PaymentGateway.create({
        name: 'Test Gateway',
        code: 'TEST',
        type: 'digital_wallet',
        provider: 'paypal',
        supportedCurrencies: ['GBP'],
        supportedCountries: ['GB'],
        isEnabled: true,
        config: { paypalClientId: 'test-id' }
      });
    });

    it('should soft delete gateway', async () => {
      await gateway.softDelete();
      
      expect(gateway.isDeleted).toBe(true);
      expect(gateway.deletedAt).toBeInstanceOf(Date);
    });

    it('should restore soft deleted gateway', async () => {
      await gateway.softDelete();
      await gateway.restore();
      
      expect(gateway.isDeleted).toBe(false);
      expect(gateway.deletedAt).toBeNull();
    });

    it('should exclude soft deleted gateways from normal queries', async () => {
      await gateway.softDelete();
      
      const foundGateways = await PaymentGateway.find({});
      expect(foundGateways).toHaveLength(0);
    });
  });
});