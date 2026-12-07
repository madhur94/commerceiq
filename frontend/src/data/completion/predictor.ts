import model from './predictorModel.json';
import type { PredictorArtifact } from '@/types/predictor';

export const predictorModel = model as unknown as PredictorArtifact;
