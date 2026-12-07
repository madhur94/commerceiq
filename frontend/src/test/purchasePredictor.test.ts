import { describe, it, expect } from 'vitest';
import { predictorModel } from '@/data/completion/predictor';
import { bisectRight, scorePurchase } from '@/utils/purchasePredictor';
import parityFixtures from './fixtures/predictorParityFixtures.json';
import type { GoldenParityFixture } from '@/types/predictor';

const fixtures = parityFixtures as GoldenParityFixture[];

describe('Batch 2: Pure TypeScript Purchase Predictor Parity & Boundaries', () => {
  it('matches Python dashboard/prediction.py::score() within 1e-12 across all 54 golden fixtures', () => {
    expect(fixtures.length).toBe(54);

    let maxCartDiff = 0;
    let maxNbDiff = 0;

    for (const fixture of fixtures) {
      const result = scorePurchase(predictorModel, fixture.input);
      const cartDiff = Math.abs(result.cartProb - fixture.expected.cartProb);
      const nbDiff = Math.abs(result.nbProb - fixture.expected.nbProb);

      if (cartDiff > maxCartDiff) maxCartDiff = cartDiff;
      if (nbDiff > maxNbDiff) maxNbDiff = nbDiff;

      expect(cartDiff).toBeLessThan(1e-12);
      expect(nbDiff).toBeLessThan(1e-12);
    }

    expect(maxCartDiff).toBeLessThan(1e-12);
    expect(maxNbDiff).toBeLessThan(1e-12);
  });

  it('implements Python bisect_right semantics at exact quantile price cuts', () => {
    expect(bisectRight(predictorModel.cuts, 54.0299)).toBe(0);
    expect(bisectRight(predictorModel.cuts, 54.03)).toBe(1);
    expect(bisectRight(predictorModel.cuts, 130.71)).toBe(2);
    expect(bisectRight(predictorModel.cuts, 231.64)).toBe(3);
    expect(bisectRight(predictorModel.cuts, 463.31)).toBe(4);
  });

  it('maps unseen categories and brands to Other while preserving Unknown as a distinct level', () => {
    const unseen = scorePurchase(predictorModel, {
      price: 179.84,
      hour: 14,
      weekday: 2,
      event: 'view',
      category: 'unseen_cat',
      brand: 'unseen_brand',
    });
    expect(unseen.normalizedCategory).toBe('Other');
    expect(unseen.normalizedBrand).toBe('Other');
    expect(unseen.categoryMappedToOther).toBe(true);
    expect(unseen.brandMappedToOther).toBe(true);

    const unknown = scorePurchase(predictorModel, {
      price: 179.84,
      hour: 14,
      weekday: 2,
      event: 'view',
      category: 'Unknown',
      brand: 'Unknown',
    });
    expect(unknown.normalizedCategory).toBe('Unknown');
    expect(unknown.normalizedBrand).toBe('Unknown');
    expect(unknown.categoryMappedToOther).toBe(false);
    expect(unknown.brandMappedToOther).toBe(false);
  });

  it('flags prices outside the training range [0.79, 2574.07] and records a valid CART path', () => {
    const low = scorePurchase(predictorModel, {
      price: 0.1,
      hour: 14,
      weekday: 2,
      event: 'view',
      category: 'electronics',
      brand: 'apple',
    });
    expect(low.priceOutOfRange).toBe(true);

    const high = scorePurchase(predictorModel, {
      price: 3500,
      hour: 14,
      weekday: 2,
      event: 'cart',
      category: 'electronics',
      brand: 'apple',
    });
    expect(high.priceOutOfRange).toBe(true);
    expect(high.cartPath.length).toBeGreaterThanOrEqual(1);
    expect(high.cartPath.length).toBeLessThanOrEqual(6);
    expect(high.engineered.cart).toBe(1);
    expect(high.engineered.weekend).toBe(0);
  });
});
