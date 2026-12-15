import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import Product from '../../models/Product.js';
import app from '../../app.js';

vi.mock('../../services/paypalWebhookVerificationService.js', () => ({ verifyPayPalWebhookSignature: vi.fn() }));

// GET /api/feeds/google-products.xml — Google Merchant Center feed.
// One item per purchasable variation; only active, published products;
// valid RSS with the g: namespace; no customer data.

describe('Merchant Center feed endpoint', () => {
  const base = {
    shortDescription: 'A phone', images: ['/images/products/a.jpg'], status: 'active', isActive: true, sku: 'FEED-PROD',
    variations: [{ condition: 'good', color: 'Obsidian', storage: '128GB', price: 410, salePrice: null, stockStatus: 'in_stock', sku: 'FEED-A-1', stockQuantity: 5 }]
  };
  beforeEach(async () => {
    await Product.deleteMany({});
    await Product.create({ ...base, name: 'GrapheneOS Pixel 10', slug: 'feed-pixel-10', baseModel: '10', sku: 'FEED-PROD-1' });
    await Product.create({ ...base, name: 'GrapheneOS Pixel 10', slug: 'feed-pixel-10-b', baseModel: '10', sku: 'FEED-PROD-2', isActive: false, variations: [{ ...base.variations[0], sku: 'FEED-OFF' }] });
    await Product.create({ ...base, name: 'GrapheneOS Pixel 9a', slug: 'feed-pixel-9a', baseModel: '9a', sku: 'FEED-PROD-3', status: 'draft', variations: [{ ...base.variations[0], sku: 'FEED-DRAFT' }] });
  });
  afterEach(async () => { await Product.deleteMany({}); });

  it('serves valid RSS 2.0 with the g: namespace as application/rss+xml', async () => {
    const r = await request(app).get('/api/feeds/google-products.xml');
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toContain('application/rss+xml');
    expect(r.text).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    expect(r.text).toContain('xmlns:g="http://base.google.com/ns/1.0"');
    expect(r.headers['cache-control']).toContain('public');
  });

  it('lists only ACTIVE, PUBLISHED products — one item per variation, keyed by SKU', async () => {
    const r = await request(app).get('/api/feeds/google-products.xml');
    expect(r.text).toContain('<g:id>FEED-A-1</g:id>');
    expect(r.text).not.toContain('FEED-OFF');
    expect(r.text).not.toContain('FEED-DRAFT');
    expect((r.text.match(/<item>/g) || []).length).toBe(1);
  });

  it('price/availability/condition match the variation; condition is never "new"', async () => {
    const r = await request(app).get('/api/feeds/google-products.xml');
    expect(r.text).toContain('<g:price>410.00 GBP</g:price>');
    expect(r.text).toContain('<g:availability>in_stock</g:availability>');
    expect(r.text).toContain('<g:condition>used</g:condition>');
    expect(r.text).not.toContain('<g:condition>new</g:condition>');
    expect(r.text).toContain('<link>https://graphene-security.com/products/feed-pixel-10?variant=FEED-A-1</link>');
  });

  it('is read-only and leaks no customer fields', async () => {
    const r = await request(app).get('/api/feeds/google-products.xml');
    expect(r.text).not.toMatch(/password|email|address|customer|__v|createdAt/);
  });
});
