// Exact port of the validation utilities in legacy/helper.js.

export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  return false;
}

type Data = Record<string, unknown>;

export function validateRequiredFields(data: Data, requiredFields: string[]) {
  const errors: string[] = [];
  requiredFields.forEach((field) => {
    if (isEmpty(data[field])) errors.push(`${field} is required`);
  });
  return { isValid: errors.length === 0, errors };
}

export function validateNumberFields(data: Data, numberFields: string[]) {
  const errors: string[] = [];
  numberFields.forEach((field) => {
    const value = data[field];
    if (value !== undefined && value !== null && value !== "") {
      const num = Number(value);
      if (isNaN(num)) errors.push(`${field} must be a valid number`);
      else if (num <= 0) errors.push(`${field} must be greater than 0`);
    }
  });
  return { isValid: errors.length === 0, errors };
}

export function isValidUrl(url: unknown): boolean {
  if (isEmpty(url)) return true; // Empty is valid (optional field)
  try {
    const urlObj = new URL(String(url));
    return urlObj.protocol === "http:" || urlObj.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateUrlFields(data: Data, urlFields: string[]) {
  const errors: string[] = [];
  urlFields.forEach((field) => {
    if (!isEmpty(data[field]) && !isValidUrl(data[field])) errors.push(`${field} must be a valid URL (https://...)`);
  });
  return { isValid: errors.length === 0, errors };
}

export function isValidEmail(email: string): boolean {
  if (isEmpty(email)) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

export function validateForm(data: Data, rules: { required?: string[]; numbers?: string[]; urls?: string[] } = {}) {
  const allErrors: string[] = [];
  if (rules.required && rules.required.length > 0) allErrors.push(...validateRequiredFields(data, rules.required).errors);
  if (rules.numbers && rules.numbers.length > 0) allErrors.push(...validateNumberFields(data, rules.numbers).errors);
  if (rules.urls && rules.urls.length > 0) allErrors.push(...validateUrlFields(data, rules.urls).errors);
  return { isValid: allErrors.length === 0, errors: allErrors, firstError: allErrors.length > 0 ? allErrors[0] : null };
}

export function validateLoginForm(email: string, password: string): { isValid: boolean; error: string | null } {
  if (isEmpty(email)) return { isValid: false, error: "Email is required" };
  if (!isValidEmail(email)) return { isValid: false, error: "Please enter a valid email address" };
  if (isEmpty(password)) return { isValid: false, error: "Password is required" };
  if (password.length < 6) return { isValid: false, error: "Password must be at least 6 characters" };
  return { isValid: true, error: null };
}

export function validateProductForm(product: Data) {
  return validateForm(product, {
    required: ["name", "unitOfSale", "unitName"],
    numbers: [],
    urls: ["imageUrl"],
  });
}
