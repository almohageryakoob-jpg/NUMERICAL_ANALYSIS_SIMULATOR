
import type { Topic } from './types';

export const TOPICS_DATA: Topic[] = [
  {
    id: 'errors',
    title: 'Error Calculation',
    subTopics: [
      { id: 'error-types', title: 'Absolute and Relative Error' },
      { id: 'rounding-errors', title: 'Rounding and Truncation Errors' },
    ],
  },
  {
    id: 'single-variable-equations',
    title: 'Solving Nonlinear Equations',
    subTopics: [
      { id: 'bisection-method', title: 'Bisection Method' },
      { id: 'secant-method', title: 'Secant Method' },
    ],
  },
  {
    id: 'linear-systems',
    title: 'Systems of Linear Equations',
    subTopics: [
      { id: 'gaussian-elimination', title: 'Gaussian Elimination' },
      { id: 'jacobi-method', title: 'Jacobi Method' },
    ],
  },
];
