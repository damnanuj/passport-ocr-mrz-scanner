// Raw fields returned by the `mrz` parser inside the worker (TD3 passport).
export interface MrzFields {
  documentCode?: string;
  issuingState?: string;
  lastName?: string;
  firstName?: string;
  documentNumber?: string;
  documentNumberCheckDigit?: string;
  nationality?: string;
  birthDate?: string; // YYMMDD
  birthDateCheckDigit?: string;
  sex?: string;
  expirationDate?: string; // YYMMDD
  expirationDateCheckDigit?: string;
  personalNumber?: string;
  compositeCheckDigit?: string;
  [key: string]: string | undefined;
}

export interface MrzParsed {
  format?: string;
  valid?: boolean;
  fields: MrzFields;
}

export interface MrzWorkerResult {
  parsed?: MrzParsed;
  ocrized?: string[];
  error?: string;
  [key: string]: unknown;
}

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
  mrzValid: boolean;
}

export type ScanProgress = (message: string) => void;
