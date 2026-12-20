import { evaluate, format } from 'mathjs';

export interface MathEvaluationResult {
  success: boolean;
  expression: string;
  result?: string;
  error?: string;
}

/**
 * Safely evaluates arithmetic, algebra, trigonometry, matrices, and scientific expressions
 * using mathjs — never uses raw eval() or new Function().
 */
export function evaluateMathExpression(rawExpression: string): MathEvaluationResult {
  const expression = (rawExpression || '').trim();
  if (!expression) {
    return {
      success: false,
      expression: '',
      error: 'Empty mathematical expression provided.',
    };
  }

  // Normalize common spoken/typed math symbols
  const normalized = expression
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\s*\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√\s*(\d+(\.\d+)?)/g, 'sqrt($1)');

  try {
    const value = evaluate(normalized);
    if (value === undefined || value === null) {
      return {
        success: false,
        expression,
        error: 'Expression did not produce a value.',
      };
    }

    const formatted =
      typeof value === 'number'
        ? format(value, { precision: 12 })
        : typeof value === 'string'
        ? value
        : format(value, { precision: 10 });

    return {
      success: true,
      expression,
      result: formatted,
    };
  } catch (err: unknown) {
    return {
      success: false,
      expression,
      error: err instanceof Error ? err.message : 'Invalid mathematical expression.',
    };
  }
}
