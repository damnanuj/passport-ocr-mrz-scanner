// Raw result posted back by the MRZ worker.
export interface MrzWorkerResult {
  ocrized?: string[];
  error?: string;
  [key: string]: unknown;
}

export type FieldKey =
  | "firstName"
  | "lastName"
  | "passportNumber"
  | "nationality"
  | "issuingCountry"
  | "gender"
  | "dateOfBirth"
  | "expiryDate"
  | "estimatedIssueDate";

/**
 * ok: read and its check digit (if any) matched
 * check: read, but a check digit failed, so review it
 * missing: could not be read
 * inferred: not in the MRZ, worked out from other fields
 * partial: only part is in the MRZ (a year without month and day)
 */
export type FieldStatus = "ok" | "check" | "missing" | "inferred" | "partial";

export interface PassportDetails {
  firstName: string;
  lastName: string;
  passportNumber: string;
  nationality: string;
  issuingCountry: string;
  gender: string;
  dateOfBirth: string;
  expiryDate: string;
  estimatedIssueDate: string;
}

export interface PassportResult {
  details: PassportDetails;
  status: Record<FieldKey, FieldStatus>;
  mrzLines: string[]; // repaired lines used for parsing
  rawLines: string[]; // what the OCR read
  valid: boolean; // every check digit matched
  score: number; // fields read correctly, used to pick the best attempt
  attempt: string; // which preprocessing gave this result
  attempts: AttemptLog[]; // every attempt, for the "How it was read" panel
}

export interface AttemptLog {
  name: string;
  rawLines: string[];
  score: number | null; // null when the MRZ could not be read
  error?: string;
}

export type ScanProgress = (message: string) => void;
