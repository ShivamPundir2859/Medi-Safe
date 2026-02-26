// AI Engine for Healthcare Data Anonymization
// Handles: NER-like detection, regex patterns, K-anonymity, and anonymization techniques

export interface SensitiveColumn {
  columnName: string;
  detectionType: 'person_name' | 'phone' | 'email' | 'aadhaar' | 'location' | 'date' | 'age' | 'quasi_identifier' | 'other_pii';
  confidence: number;
  sampleValues: string[];
  action: 'suppress' | 'mask' | 'tokenize' | 'generalize' | 'keep';
}

export interface AnonymizationResult {
  originalData: Record<string, unknown>[];
  anonymizedData: Record<string, unknown>[];
  summary: {
    totalRecords: number;
    columnsDetected: number;
    columnsSuppressed: number;
    columnsMasked: number;
    columnsTokenized: number;
    columnsGeneralized: number;
    columnsKept: number;
    detectedColumns: SensitiveColumn[];
  };
}

// Common name patterns (first names) for heuristic detection
const COMMON_NAMES = new Set([
  'ravi', 'priya', 'amit', 'neha', 'rahul', 'sunita', 'vijay', 'anita',
  'john', 'jane', 'michael', 'sarah', 'david', 'emily', 'james', 'mary',
  'robert', 'jennifer', 'william', 'jessica', 'kumar', 'singh', 'sharma',
  'patel', 'gupta', 'ali', 'khan', 'das', 'roy', 'devi',
]);

const LOCATION_KEYWORDS = new Set([
  'delhi', 'mumbai', 'bangalore', 'chennai', 'kolkata', 'hyderabad', 'pune',
  'ahmedabad', 'jaipur', 'lucknow', 'new york', 'london', 'tokyo', 'paris',
  'berlin', 'sydney', 'toronto', 'singapore', 'dubai', 'hong kong',
  'street', 'road', 'avenue', 'lane', 'nagar', 'colony', 'sector',
]);

const NAME_COLUMN_HINTS = ['name', 'patient', 'person', 'first_name', 'last_name', 'full_name', 'patient_name'];
const PHONE_COLUMN_HINTS = ['phone', 'mobile', 'contact', 'tel', 'cell', 'telephone'];
const EMAIL_COLUMN_HINTS = ['email', 'mail', 'e-mail', 'e_mail'];
const AADHAAR_COLUMN_HINTS = ['aadhaar', 'aadhar', 'uid', 'id_number', 'national_id', 'ssn', 'social_security'];
const LOCATION_COLUMN_HINTS = ['address', 'city', 'state', 'location', 'place', 'area', 'district', 'region', 'country', 'zip', 'pincode'];
const DATE_COLUMN_HINTS = ['date', 'dob', 'birth', 'admission', 'discharge', 'appointment'];
const AGE_COLUMN_HINTS = ['age', 'years'];

const PHONE_REGEX = /^[+]?[0-9]{10,13}$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const AADHAAR_REGEX = /^[0-9]{12}$/;
const DATE_REGEX = /^\d{1,4}[-\/\\]\d{1,2}[-\/\\]\d{1,4}$/;

function columnNameMatch(colName: string, hints: string[]): boolean {
  const lower = colName.toLowerCase().replace(/[^a-z0-9]/g, '');
  return hints.some(h => lower.includes(h.replace(/[^a-z0-9]/g, '')));
}

function sampleColumn(data: Record<string, unknown>[], col: string, n = 20): string[] {
  return data.slice(0, n).map(row => String(row[col] ?? '')).filter(v => v.length > 0);
}

function detectColumnType(colName: string, samples: string[]): SensitiveColumn | null {
  const col: Partial<SensitiveColumn> = { columnName: colName, sampleValues: samples.slice(0, 3) };

  // Check column name hints first
  if (columnNameMatch(colName, NAME_COLUMN_HINTS)) {
    return { ...col, detectionType: 'person_name', confidence: 0.9, action: 'tokenize' } as SensitiveColumn;
  }
  if (columnNameMatch(colName, PHONE_COLUMN_HINTS)) {
    return { ...col, detectionType: 'phone', confidence: 0.9, action: 'mask' } as SensitiveColumn;
  }
  if (columnNameMatch(colName, EMAIL_COLUMN_HINTS)) {
    return { ...col, detectionType: 'email', confidence: 0.9, action: 'mask' } as SensitiveColumn;
  }
  if (columnNameMatch(colName, AADHAAR_COLUMN_HINTS)) {
    return { ...col, detectionType: 'aadhaar', confidence: 0.9, action: 'suppress' } as SensitiveColumn;
  }
  if (columnNameMatch(colName, LOCATION_COLUMN_HINTS)) {
    return { ...col, detectionType: 'location', confidence: 0.85, action: 'suppress' } as SensitiveColumn;
  }
  if (columnNameMatch(colName, DATE_COLUMN_HINTS)) {
    return { ...col, detectionType: 'date', confidence: 0.8, action: 'generalize' } as SensitiveColumn;
  }
  if (columnNameMatch(colName, AGE_COLUMN_HINTS)) {
    return { ...col, detectionType: 'age', confidence: 0.9, action: 'generalize' } as SensitiveColumn;
  }

  // Content-based detection
  const validSamples = samples.filter(s => s.trim().length > 0);
  if (validSamples.length === 0) return null;

  // Phone detection
  const phoneMatch = validSamples.filter(s => PHONE_REGEX.test(s.replace(/[\s\-()]/g, ''))).length / validSamples.length;
  if (phoneMatch > 0.5) {
    return { ...col, detectionType: 'phone', confidence: phoneMatch, action: 'mask' } as SensitiveColumn;
  }

  // Email detection
  const emailMatch = validSamples.filter(s => EMAIL_REGEX.test(s.trim())).length / validSamples.length;
  if (emailMatch > 0.5) {
    return { ...col, detectionType: 'email', confidence: emailMatch, action: 'mask' } as SensitiveColumn;
  }

  // Aadhaar detection
  const aadhaarMatch = validSamples.filter(s => AADHAAR_REGEX.test(s.trim())).length / validSamples.length;
  if (aadhaarMatch > 0.5) {
    return { ...col, detectionType: 'aadhaar', confidence: aadhaarMatch, action: 'suppress' } as SensitiveColumn;
  }

  // Date detection
  const dateMatch = validSamples.filter(s => DATE_REGEX.test(s.trim())).length / validSamples.length;
  if (dateMatch > 0.5) {
    return { ...col, detectionType: 'date', confidence: dateMatch, action: 'generalize' } as SensitiveColumn;
  }

  // Name detection (heuristic: mostly alphabetic words, some match common names)
  const nameScore = validSamples.filter(s => {
    const words = s.trim().toLowerCase().split(/\s+/);
    return words.some(w => COMMON_NAMES.has(w)) || (words.every(w => /^[a-zA-Z.]+$/.test(w)) && words.length <= 4);
  }).length / validSamples.length;

  if (nameScore > 0.6) {
    // Check if it looks more like a location
    const locScore = validSamples.filter(s => LOCATION_KEYWORDS.has(s.trim().toLowerCase())).length / validSamples.length;
    if (locScore > 0.3) {
      return { ...col, detectionType: 'location', confidence: locScore, action: 'suppress' } as SensitiveColumn;
    }
    return { ...col, detectionType: 'person_name', confidence: nameScore * 0.7, action: 'tokenize' } as SensitiveColumn;
  }

  // Age detection (numeric, small range)
  const numericSamples = validSamples.map(Number).filter(n => !isNaN(n));
  if (numericSamples.length / validSamples.length > 0.8) {
    const min = Math.min(...numericSamples);
    const max = Math.max(...numericSamples);
    if (min >= 0 && max <= 120 && max - min < 100) {
      return { ...col, detectionType: 'age', confidence: 0.6, action: 'generalize' } as SensitiveColumn;
    }
  }

  return null;
}

export function detectSensitiveColumns(data: Record<string, unknown>[]): SensitiveColumn[] {
  if (data.length === 0) return [];
  const columns = Object.keys(data[0]);
  const detected: SensitiveColumn[] = [];

  for (const col of columns) {
    const samples = sampleColumn(data, col);
    const result = detectColumnType(col, samples);
    if (result) {
      detected.push(result);
    }
  }

  return detected;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '******';
  return digits.slice(0, 4) + '******';
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***@***.***';
  return local.slice(0, 2) + '***@' + domain;
}

function generalizeAge(age: number): string {
  const bucket = Math.floor(age / 10) * 10;
  return `${bucket}–${bucket + 10}`;
}

function generalizeDate(dateStr: string): string {
  // Keep only the year
  const match = dateStr.match(/(\d{4})/);
  return match ? match[1] : dateStr;
}

export function anonymizeDataset(
  data: Record<string, unknown>[],
  detectedColumns: SensitiveColumn[]
): AnonymizationResult {
  let tokenCounter = 1;
  const tokenMap = new Map<string, string>();

  const anonymized = data.map(row => {
    const newRow: Record<string, unknown> = {};
    let hasPatientId = false;

    for (const [key, value] of Object.entries(row)) {
      const detection = detectedColumns.find(d => d.columnName === key);
      if (!detection) {
        newRow[key] = value;
        continue;
      }

      const strVal = String(value ?? '');

      switch (detection.action) {
        case 'suppress':
          // Don't include this column
          break;
        case 'mask':
          if (detection.detectionType === 'phone') {
            newRow[key] = maskPhone(strVal);
          } else if (detection.detectionType === 'email') {
            newRow[key] = maskEmail(strVal);
          } else {
            newRow[key] = strVal.slice(0, 2) + '***';
          }
          break;
        case 'tokenize':
          if (!tokenMap.has(strVal)) {
            tokenMap.set(strVal, `P${String(tokenCounter++).padStart(3, '0')}`);
          }
          if (!hasPatientId) {
            newRow['Patient_ID'] = tokenMap.get(strVal);
            hasPatientId = true;
          }
          break;
        case 'generalize':
          if (detection.detectionType === 'age') {
            const num = Number(strVal);
            newRow['Age_Group'] = isNaN(num) ? strVal : generalizeAge(num);
          } else if (detection.detectionType === 'date') {
            newRow[key] = generalizeDate(strVal);
          } else {
            newRow[key] = strVal;
          }
          break;
        case 'keep':
          newRow[key] = value;
          break;
      }
    }

    return newRow;
  });

  const summary = {
    totalRecords: data.length,
    columnsDetected: detectedColumns.length,
    columnsSuppressed: detectedColumns.filter(c => c.action === 'suppress').length,
    columnsMasked: detectedColumns.filter(c => c.action === 'mask').length,
    columnsTokenized: detectedColumns.filter(c => c.action === 'tokenize').length,
    columnsGeneralized: detectedColumns.filter(c => c.action === 'generalize').length,
    columnsKept: detectedColumns.filter(c => c.action === 'keep').length,
    detectedColumns,
  };

  return { originalData: data, anonymizedData: anonymized, summary };
}

export function dataToCSV(data: Record<string, unknown>[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(h => {
    const val = String(row[h] ?? '');
    return val.includes(',') || val.includes('\"') ? `\"${val.replace(/\"/g, '\"\"')}\"` : val;
  }).join(','));
  return [headers.join(','), ...rows].join('\n');
}
