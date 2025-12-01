export interface Stock {
  symbol: string;
  name: string;
  sector?: string;
}

export interface OHLCVData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  vwap?: number;
  rsi?: number;
  macd?: {
    histogram?: number;
    signal?: number;
    macd?: number;
  };
}

export type TimeFrame = 'D' | 'W' | 'M' | '1' | '5' | '15' | '60' | '240';