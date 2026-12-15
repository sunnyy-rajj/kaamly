const ApiError = require('./ApiError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{7,16}$/;
const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isEmpty = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

/**
 * Declarative body validator.
 *
 * `validate({ email: { required: true, type: 'email' } })` puts the cleaned
 * values on `req.validated` and responds 422 with field errors when invalid.
 * Fields that were not sent are skipped, which keeps it usable for PATCH/PUT
 * style partial updates.
 */
function validate(schema) {
  return (req, res, next) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const errors = {};
    const values = {};

    for (const [field, rules] of Object.entries(schema)) {
      const label = rules.label || field;
      let value = body[field];

      if (typeof value === 'string') value = value.trim();

      if (isEmpty(value)) {
        if (rules.required) {
          errors[field] = `${label} is required`;
          continue;
        }
        if (rules.default !== undefined) values[field] = rules.default;
        continue;
      }

      switch (rules.type) {
        case 'email': {
          const email = String(value).toLowerCase();
          if (!EMAIL_PATTERN.test(email)) {
            errors[field] = `Enter a valid ${label.toLowerCase()}`;
            continue;
          }
          values[field] = email;
          continue;
        }
        case 'phone': {
          const phone = String(value);
          if (!PHONE_PATTERN.test(phone)) {
            errors[field] = `Enter a valid ${label.toLowerCase()}`;
            continue;
          }
          values[field] = phone;
          continue;
        }
        case 'pincode': {
          const pincode = String(value);
          if (!PINCODE_PATTERN.test(pincode)) {
            errors[field] = `${label} must be a 6 digit PIN code`;
            continue;
          }
          values[field] = pincode;
          continue;
        }
        case 'number':
        case 'integer': {
          const number = Number(value);
          if (Number.isNaN(number)) {
            errors[field] = `${label} must be a number`;
            continue;
          }
          if (rules.type === 'integer' && !Number.isInteger(number)) {
            errors[field] = `${label} must be a whole number`;
            continue;
          }
          if (rules.min !== undefined && number < rules.min) {
            errors[field] = `${label} must be at least ${rules.min}`;
            continue;
          }
          if (rules.max !== undefined && number > rules.max) {
            errors[field] = `${label} must be at most ${rules.max}`;
            continue;
          }
          values[field] = number;
          continue;
        }
        case 'boolean': {
          values[field] = value === true || value === 'true' || value === 1 || value === '1';
          continue;
        }
        case 'enum': {
          if (!rules.values.includes(value)) {
            errors[field] = `${label} is invalid`;
            continue;
          }
          values[field] = value;
          continue;
        }
        case 'date': {
          if (!DATE_PATTERN.test(String(value)) || Number.isNaN(new Date(value).getTime())) {
            errors[field] = `${label} must be a valid date (YYYY-MM-DD)`;
            continue;
          }
          values[field] = String(value);
          continue;
        }
        case 'array': {
          if (!Array.isArray(value)) {
            errors[field] = `${label} must be a list`;
            continue;
          }
          if (rules.minItems !== undefined && value.length < rules.minItems) {
            errors[field] = `Select at least ${rules.minItems} ${label.toLowerCase()}`;
            continue;
          }
          if (rules.maxItems !== undefined && value.length > rules.maxItems) {
            errors[field] = `Select at most ${rules.maxItems} ${label.toLowerCase()}`;
            continue;
          }
          if (rules.of === 'integer') {
            const numbers = value.map((item) => Number(item));
            if (numbers.some((item) => !Number.isInteger(item) || item <= 0)) {
              errors[field] = `${label} contains an invalid value`;
              continue;
            }
            values[field] = [...new Set(numbers)];
            continue;
          }
          values[field] = value;
          continue;
        }
        default: {
          const text = String(value);
          if (rules.minLength !== undefined && text.length < rules.minLength) {
            errors[field] = `${label} must be at least ${rules.minLength} characters`;
            continue;
          }
          if (rules.maxLength !== undefined && text.length > rules.maxLength) {
            errors[field] = `${label} must be at most ${rules.maxLength} characters`;
            continue;
          }
          values[field] = text;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(ApiError.unprocessable('Please check the highlighted fields', errors));
    }

    req.validated = values;
    return next();
  };
}

module.exports = { validate, EMAIL_PATTERN, PHONE_PATTERN, PINCODE_PATTERN };
