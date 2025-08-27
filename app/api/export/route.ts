import { NextRequest } from 'next/server';
import * as XLSX from 'xlsx';

interface AnalysisResult {
  candidateName: string;
  matchPercentage: number;
  keySkillsPresent: string[];
  missingSkills: string[];
  notes: string;
  fileName: string;
}

export async function POST(request: NextRequest) {
  try {
    const { results }: { results: AnalysisResult[] } = await request.json();

    if (!results || results.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No results to export' }),
        { status: 400 }
      );
    }

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    
    // Prepare data for Excel
    const excelData = results
      .sort((a, b) => b.matchPercentage - a.matchPercentage)
      .map((result, index) => ({
        'Rank': index + 1,
        'Candidate Name': result.candidateName,
        'File Name': result.fileName,
        'Match Percentage': `${result.matchPercentage}%`,
        'Key Skills Present': result.keySkillsPresent.join(', '),
        'Missing Skills': result.missingSkills.join(', '),
        'Notes': result.notes,
        'Status': result.matchPercentage >= 80 ? 'Excellent Match' :
                 result.matchPercentage >= 50 ? 'Good Match' : 'Poor Match'
      }));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const colWidths = [
      { wch: 5 },  // Rank
      { wch: 25 }, // Candidate Name
      { wch: 30 }, // File Name
      { wch: 12 }, // Match Percentage
      { wch: 40 }, // Key Skills Present
      { wch: 40 }, // Missing Skills
      { wch: 50 }, // Notes
      { wch: 15 }  // Status
    ];
    worksheet['!cols'] = colWidths;

    // Add conditional formatting (colors) based on match percentage
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:H1');
    
    for (let row = 1; row <= results.length; row++) {
      const result = results[row - 1];
      const cellRef = `D${row + 1}`; // Match Percentage column
      
      if (worksheet[cellRef]) {
        // Color coding based on match percentage
        if (result.matchPercentage >= 80) {
          worksheet[cellRef].s = {
            fill: {
              fgColor: { rgb: "90EE90" }, // Light green
            },
            font: {
              bold: true,
              color: { rgb: "006400" } // Dark green
            }
          };
        } else if (result.matchPercentage >= 50) {
          worksheet[cellRef].s = {
            fill: {
              fgColor: { rgb: "FFFFE0" }, // Light yellow
            },
            font: {
              color: { rgb: "B8860B" } // Dark goldenrod
            }
          };
        } else {
          worksheet[cellRef].s = {
            fill: {
              fgColor: { rgb: "FFE4E1" }, // Light red
            },
            font: {
              color: { rgb: "8B0000" } // Dark red
            }
          };
        }
      }
    }

    // Add summary sheet
    const summaryData = [
      { Metric: 'Total Candidates', Value: results.length },
      { Metric: 'Excellent Matches (80%+)', Value: results.filter(r => r.matchPercentage >= 80).length },
      { Metric: 'Good Matches (50-79%)', Value: results.filter(r => r.matchPercentage >= 50 && r.matchPercentage < 80).length },
      { Metric: 'Poor Matches (<50%)', Value: results.filter(r => r.matchPercentage < 50).length },
      { Metric: 'Average Match %', Value: `${Math.round(results.reduce((sum, r) => sum + r.matchPercentage, 0) / results.length)}%` },
      { Metric: 'Highest Match %', Value: `${Math.max(...results.map(r => r.matchPercentage))}%` },
      { Metric: 'Lowest Match %', Value: `${Math.min(...results.map(r => r.matchPercentage))}%` }
    ];

    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    summarySheet['!cols'] = [{ wch: 25 }, { wch: 15 }];

    // Add sheets to workbook
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Detailed Results');

    // Generate Excel file
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

    // Return as blob
    return new Response(excelBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="cv-analysis-report.xlsx"',
      },
    });

  } catch (error) {
    console.error('Export error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to export Excel file' }),
      { status: 500 }
    );
  }
}