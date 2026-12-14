// Topic areas and exam weight ranges (%) per the CFA Institute curriculum
// for the 2025–2026 exam cycles. Level I includes its learning modules;
// Levels II and III start with topic areas only — add readings as you go.

const L1 = [
  ['Ethical and Professional Standards', 15, 20, [
    'Ethics and Trust in the Investment Profession',
    'Code of Ethics and Standards of Professional Conduct',
    'Guidance for Standards I–VII',
    'Introduction to the Global Investment Performance Standards (GIPS)',
    'Ethics Application',
  ]],
  ['Quantitative Methods', 6, 9, [
    'Rates and Returns',
    'Time Value of Money in Finance',
    'Statistical Measures of Asset Returns',
    'Probability Trees and Conditional Expectations',
    'Portfolio Mathematics',
    'Simulation Methods',
    'Estimation and Inference',
    'Hypothesis Testing',
    'Parametric and Non-Parametric Tests of Independence',
    'Simple Linear Regression',
    'Introduction to Big Data Techniques',
  ]],
  ['Economics', 6, 9, [
    'The Firm and Market Structures',
    'Understanding Business Cycles',
    'Fiscal Policy',
    'Monetary Policy',
    'Introduction to Geopolitics',
    'International Trade',
    'Capital Flows and the FX Market',
    'Exchange Rate Calculations',
  ]],
  ['Financial Statement Analysis', 11, 14, [
    'Introduction to Financial Statement Analysis',
    'Analyzing Income Statements',
    'Analyzing Balance Sheets',
    'Analyzing Statements of Cash Flows I',
    'Analyzing Statements of Cash Flows II',
    'Analysis of Inventories',
    'Analysis of Long-Term Assets',
    'Topics in Long-Term Liabilities and Equity',
    'Analysis of Income Taxes',
    'Financial Reporting Quality',
    'Financial Analysis Techniques',
    'Introduction to Financial Statement Modeling',
  ]],
  ['Corporate Issuers', 6, 9, [
    'Organizational Forms, Corporate Issuer Features, and Ownership',
    'Investors and Other Stakeholders',
    'Corporate Governance: Conflicts, Mechanisms, Risks, and Benefits',
    'Working Capital and Liquidity',
    'Capital Investments and Capital Allocation',
    'Capital Structure',
    'Business Models',
  ]],
  ['Equity Investments', 11, 14, [
    'Market Organization and Structure',
    'Security Market Indexes',
    'Market Efficiency',
    'Overview of Equity Securities',
    'Company Analysis: Past and Present',
    'Industry and Competitive Analysis',
    'Company Analysis: Forecasting',
    'Equity Valuation: Concepts and Basic Tools',
  ]],
  ['Fixed Income', 11, 14, [
    'Fixed-Income Instrument Features',
    'Fixed-Income Cash Flows and Types',
    'Fixed-Income Issuance and Trading',
    'Fixed-Income Markets for Corporate Issuers',
    'Fixed-Income Markets for Government Issuers',
    'Fixed-Income Bond Valuation: Prices and Yields',
    'Yield and Yield Spread Measures for Fixed-Rate Bonds',
    'Yield and Yield Spread Measures for Floating-Rate Instruments',
    'The Term Structure of Interest Rates: Spot, Par, and Forward Curves',
    'Interest Rate Risk and Return',
    'Yield-Based Bond Duration Measures and Properties',
    'Yield-Based Bond Convexity and Portfolio Properties',
    'Curve-Based and Empirical Fixed-Income Risk Measures',
    'Credit Risk',
    'Credit Analysis for Government Issuers',
    'Credit Analysis for Corporate Issuers',
    'Fixed-Income Securitization',
    'Asset-Backed Security (ABS) Instrument and Market Features',
    'Mortgage-Backed Security (MBS) Instrument and Market Features',
  ]],
  ['Derivatives', 5, 8, [
    'Derivative Instrument and Derivative Market Features',
    'Forward Commitment and Contingent Claim Features and Instruments',
    'Derivative Benefits, Risks, and Issuer and Investor Uses',
    'Arbitrage, Replication, and the Cost of Carry in Pricing Derivatives',
    'Pricing and Valuation of Forward Contracts and for an Underlying with Varying Maturities',
    'Pricing and Valuation of Futures Contracts',
    'Pricing and Valuation of Interest Rate and Other Swaps',
    'Pricing and Valuation of Options',
    'Option Replication Using Put–Call Parity',
    'Valuing a Derivative Using a One-Period Binomial Model',
  ]],
  ['Alternative Investments', 7, 10, [
    'Alternative Investment Features, Methods, and Structures',
    'Alternative Investment Performance and Returns',
    'Investments in Private Capital: Equity and Debt',
    'Real Estate and Infrastructure',
    'Natural Resources',
    'Hedge Funds',
    'Introduction to Digital Assets',
  ]],
  ['Portfolio Management', 8, 12, [
    'Portfolio Risk and Return: Part I',
    'Portfolio Risk and Return: Part II',
    'Portfolio Management: An Overview',
    'Basics of Portfolio Planning and Construction',
    'The Behavioral Biases of Individuals',
    'Introduction to Risk Management',
  ]],
];

const L2 = [
  ['Ethical and Professional Standards', 10, 15],
  ['Quantitative Methods', 5, 10],
  ['Economics', 5, 10],
  ['Financial Statement Analysis', 10, 15],
  ['Corporate Issuers', 5, 10],
  ['Equity Valuation', 10, 15],
  ['Fixed Income', 10, 15],
  ['Derivatives', 5, 10],
  ['Alternative Investments', 5, 10],
  ['Portfolio Management', 10, 15],
];

const L3 = [
  ['Asset Allocation', 15, 20],
  ['Portfolio Construction', 15, 20],
  ['Performance Measurement', 5, 10],
  ['Derivatives and Risk Management', 10, 15],
  ['Ethical and Professional Standards', 10, 15],
  ['Pathway (Portfolio Mgmt / Private Markets / Private Wealth)', 30, 35],
];

const LEVELS = { 1: L1, 2: L2, 3: L3 };

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function buildTopics(level) {
  return (LEVELS[level] || L1).map(([name, weightMin, weightMax, readings = []]) => ({
    id: uid(),
    name,
    weightMin,
    weightMax,
    status: 'Not started',
    confidence: 0, // 0 = not rated yet
    readings: readings.map((r) => ({ id: uid(), name: r, done: false })),
  }));
}

export const STATUSES = ['Not started', 'Reading', 'Revising', 'Done'];
export const STATUS_PROGRESS = { 'Not started': 0, Reading: 1 / 3, Revising: 2 / 3, Done: 1 };
