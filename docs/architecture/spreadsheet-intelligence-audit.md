# Spreadsheet + document intelligence audit (Stage 7L)

Covered: `parseSheetFile` (CSV + XLSX, offset-safe 7G),
`analyzeSheet` column profiles (type, missing, unique,
numeric sum/mean/median/min/max/stdDev, z-score anomalies,
duplicate rows, completeness), `analyzeWorkbook`,
workbook cell coercion + typed Excel output (1A), table
extraction smoke, upload budgets (25 MB/file, 20 files,
page/image budgets 5D/1C) as the large-sheet guard at the
route layer.

Gaps closed in 7L (os smoke):

- Arabic headers preserved; Arabic sheet numeric column
  profiles correctly (sum 600).
- Empty sheet analyzes cleanly (rowCount 0, completeness 1).
- Corrupt XLSX (PK header + garbage) throws instead of
  silently passing; route maps it to the API error shape.
- 5,000-row sheet analyzes with correct body row count.
- CSV workbook analyzes as one sheet.

xlsx dependency unchanged; replacing it stays Naimat's
decision (5P brief). No budget numbers invented beyond
the existing upload guards.
