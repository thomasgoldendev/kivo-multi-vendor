import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';
import { StoreCustomizationDto } from './customization.dto';
import type { StoreCustomization } from './customization.types';

function firstMessage(errors: ValidationError[]): string {
  for (const err of errors) {
    if (err.constraints) {
      const messages = Object.values(err.constraints);
      if (messages.length > 0) return messages[0];
    }
    if (err.children && err.children.length > 0) {
      const child = firstMessage(err.children);
      if (child) return child;
    }
  }
  return 'Invalid customization shape';
}

/**
 * Validate a customization against the closed-union DTO using the same rules as
 * the save endpoint's global ValidationPipe (whitelist + forbidNonWhitelisted).
 * Returns the first human-readable error message, or null when the shape is
 * valid. Used to reject malformed / out-of-union AI redesign output before it
 * reaches the editor.
 */
export function validateCustomization(
  design: StoreCustomization,
): string | null {
  const instance = plainToInstance(StoreCustomizationDto, design);
  const errors = validateSync(instance as object, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.length === 0 ? null : firstMessage(errors);
}
