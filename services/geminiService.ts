import { GoogleGenAI } from "@google/genai";
import { Stock } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Cache to prevent re-fetching the list constantly during a session
let cachedStockList: Stock[] | null = null;

// Accurate TradingView Tickers for EGX 30
export const EGX30_FALLBACK: Stock[] = [
  { symbol: "COMI", name: "CIB Bank", sector: "Banking" },
  { symbol: "EAST", name: "Eastern Company", sector: "Tobacco" },
  { symbol: "EFID", name: "Edita Food", sector: "Food" },
  { symbol: "HRHO", name: "EFG Hermes", sector: "Financial" },
  { symbol: "TMGH", name: "Talaat Moustafa", sector: "Real Estate" },
  { symbol: "SWDY", name: "Elsewedy Electric", sector: "Industrial" },
  { symbol: "ETEL", name: "Telecom Egypt", sector: "Telecom" },
  { symbol: "ESRS", name: "Ezz Steel", sector: "Resources" },
  { symbol: "FWRY", name: "Fawry", sector: "Tech" },
  { symbol: "ORAS", name: "Orascom Const", sector: "Construction" },
  { symbol: "HDBK", name: "HDBank", sector: "Banking" },
  { symbol: "EKHO", name: "Egypt Kuwait", sector: "Financial" },
  { symbol: "AMOC", name: "AMOC", sector: "Energy" },
  { symbol: "ABUK", name: "Abu Qir", sector: "Chemicals" },
  { symbol: "SKPC", name: "Sidi Kerir", sector: "Chemicals" },
  { symbol: "ISPH", name: "Ibnsina Pharma", sector: "Pharma" },
  { symbol: "CICH", name: "CI Capital", sector: "Financial" },
  { symbol: "MFPC", name: "MOPCO", sector: "Chemicals" },
  { symbol: "ORWE", name: "Oriental Weavers", sector: "Textiles" },
  { symbol: "HELI", name: "Heliopolis", sector: "Real Estate" },
  { symbol: "PHDC", name: "Palm Hills", sector: "Real Estate" },
  { symbol: "ADIB", name: "Abu Dhabi Islamic", sector: "Banking" },
  { symbol: "CIEB", name: "Credit Agricole", sector: "Banking" },
  { symbol: "JUFO", name: "Juhayna", sector: "Food" },
  { symbol: "EFIH", name: "e-finance", sector: "Tech" },
  { symbol: "DOMT", name: "Domty", sector: "Food" },
  { symbol: "ORHD", name: "Orascom Dev", sector: "Real Estate" },
  { symbol: "AUTO", name: "GB Corp", sector: "Auto" },
  { symbol: "CLHO", name: "Cleopatra Hosp", sector: "Healthcare" },
  { symbol: "ZMID", name: "Zahraa Maadi", sector: "Real Estate" }
];

// Map common aliases or names to the correct TradingView Ticker
const TICKER_MAP: Record<string, string> = {
  "CIB": "COMI",
  "EFG": "HRHO",
  "HERMES": "HRHO",
  "EASTERN": "EAST",
  "TALAAT": "TMGH",
  "ELSEWEDY": "SWDY",
  "TELECOM": "ETEL",
  "EZZ": "ESRS",
  "ABUQIR": "ABUK",
  "MOPCO": "MFPC",
  "CIEB": "CIEB", // Credit Agricole
  "QNB": "QNBA", // QNB Alahli
  "ACGC": "ACGC", // Arab Cotton Ginning
  "EGAL": "EGAL", // Egypt Aluminum
};

export const cleanSymbol = (rawSymbol: string): string => {
  // Remove .CA suffix first to avoid confusion
  let s = rawSymbol.toUpperCase().trim();
  if (s.endsWith('.CA')) {
    s = s.substring(0, s.length - 3);
  }
  
  // Clean special chars
  const upper = s.replace(/[^A-Z0-9]/g, '');
  
  // Check mapping
  if (TICKER_MAP[upper]) return TICKER_MAP[upper];
  
  return upper;
};

export const fetchEGX30List = async (forceRefresh: boolean = false): Promise<Stock[]> => {
  if (cachedStockList && !forceRefresh) return cachedStockList;

  try {
    const model = "gemini-2.5-flash"; 
    const response = await ai.models.generateContent({
      model,
      contents: "List the top 30 companies in the EGX 30 index (Egyptian Exchange). Return a raw JSON array of objects with 'symbol', 'name' and 'sector'. IMPORTANT: The 'symbol' must be the specific TradingView Ticker (e.g. use 'COMI' for CIB, 'HRHO' for EFG Hermes, 'TMGH' for Talaat Moustafa). Do not use aliases. Do not use markdown blocks.",
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    let text = response.text;
    if (!text) throw new Error("No data");
    
    // Clean up potential markdown formatting
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start !== -1 && end !== -1) {
        text = text.substring(start, end + 1);
    }
    
    const rawStocks = JSON.parse(text) as Stock[];
    
    if (!Array.isArray(rawStocks) || rawStocks.length < 10) throw new Error("Insufficient data");

    // Post-process symbols to ensure they are valid TradingView tickers
    const stocks = rawStocks.map(s => ({
      ...s,
      symbol: cleanSymbol(s.symbol)
    }));
    
    cachedStockList = stocks;
    return stocks;
  } catch (error) {
    console.warn("Using fallback list due to fetch error:", error);
    cachedStockList = EGX30_FALLBACK;
    return EGX30_FALLBACK;
  }
};
