import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import * as pdfjsLib from 'pdfjs-dist';
import Tesseract from 'tesseract.js';

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function SugarLevelAnalysis({ user }) {
  const [reports, setReports] = useState([]);
  const [sugarData, setSugarData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [analysisResults, setAnalysisResults] = useState({});
  const [manualEntry, setManualEntry] = useState(null);

  useEffect(() => {
    if (user) {
      loadReports();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadReports() {
    try {
      const reportsCol = collection(db, 'profiles', user.uid, 'medical_reports');
      const snapshot = await getDocs(reportsCol);
      const reportsData = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setReports(reportsData);
      console.log('Loaded reports:', reportsData.length);
    } catch (err) {
      console.error('Failed to load reports:', err);
      setError('Failed to load medical reports');
    } finally {
      setLoading(false);
    }
  }

  async function extractSugarLevelFromPDF(base64Data, reportId) {
    try {
      console.log('📄 Extracting from PDF...');
      
      // Convert base64 to Uint8Array
      const binaryString = atob(base64Data.split(',')[1] || base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Load PDF
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      let fullText = '';

      // Extract text from all pages
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item) => item.str).join(' ');
        fullText += pageText + ' ';
      }

      console.log('📝 Extracted PDF text:', fullText);

      // Extract sugar level using regex patterns - MORE FLEXIBLE
      const patterns = [
        // Pattern 1: Explicit glucose/sugar labels
        /(?:fasting\s+)?(?:blood\s+)?(?:serum\s+)?sugar\s*[:\=\s]+(\d+(?:\.\d+)?)/gi,
        /(?:fasting\s+)?(?:blood\s+)?(?:serum\s+)?glucose\s*[:\=\s]+(\d+(?:\.\d+)?)/gi,
        /(?:random\s+)?glucose[:\=\s]+(\d+(?:\.\d+)?)/gi,
        /FBS\s*[:\=\s]+(\d+(?:\.\d+)?)/gi,
        /RBS\s*[:\=\s]+(\d+(?:\.\d+)?)/gi,
        /PPBS\s*[:\=\s]+(\d+(?:\.\d+)?)/gi,
        // Pattern 2: Numbers with mg/dL suffix
        /(\d+(?:\.\d+)?)\s*(?:mg|mg\/dl|mg\/dL|mg\sdl)/gi,
        // Pattern 3: Just look for large 2-3 digit numbers (common glucose range)
        /\b([1-9]\d{2})\b/g, // 100-999
        /\b([1-4]\d)\b/g, // 10-49 (low range) or 50-99 (normal range) - use with caution
      ];

      let sugarLevel = null;
      
      for (const pattern of patterns) {
        console.log(`🔍 Testing pattern: ${pattern}`);
        const matches = fullText.match(pattern);
        console.log(`   Found matches: ${matches ? matches.join(', ') : 'none'}`);
        
        if (matches) {
          for (const match of matches) {
            const numberMatch = match.match(/\d+(?:\.\d+)?/);
            if (numberMatch) {
              const value = parseFloat(numberMatch[0]);
              console.log(`   Testing value: ${value}`);
              
              // Reasonable glucose range: 30-500 mg/dL
              if (value >= 30 && value <= 500) {
                sugarLevel = value;
                console.log(`✅ FOUND: ${sugarLevel} mg/dL`);
                return sugarLevel;
              }
            }
          }
        }
      }

      console.log('❌ No glucose value found in PDF');
      return null;
    } catch (err) {
      console.error('Error extracting sugar level from PDF:', err);
      return null;
    }
  }

  async function extractSugarLevelFromImage(base64Data, reportId) {
    let worker = null;
    try {
      console.log('🔍 Starting OCR on image...');
      console.log('📊 Base64 data length:', base64Data.length);
      
      // Convert base64 to Blob
      let binaryString = base64Data;
      if (base64Data.includes(',')) {
        console.log('⚙️ Removing data URI prefix...');
        binaryString = base64Data.split(',')[1];
      }
      
      try {
        const binaryData = atob(binaryString);
        const bytes = new Uint8Array(binaryData.length);
        for (let i = 0; i < binaryData.length; i++) {
          bytes[i] = binaryData.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'image/jpeg' });
        console.log('📸 Image blob created successfully, size:', blob.size, 'bytes');
      } catch (blobErr) {
        console.error('❌ Error creating blob:', blobErr);
        throw blobErr;
      }

      // Create a new worker for this image
      console.log('👷 Creating Tesseract worker...');
      worker = Tesseract.createWorker({
        logger: (m) => {
          console.log(`⏳ ${m.status}: ${m.progress > 0 ? (m.progress * 100).toFixed(1) + '%' : ''}`);
        },
      });

      console.log('📦 Loading worker...');
      await worker.load();
      console.log('✅ Worker loaded');
      
      console.log('🌐 Loading English language...');
      await worker.loadLanguage('eng');
      console.log('✅ Language loaded');
      
      console.log('🚀 Initializing worker...');
      await worker.initialize('eng');
      console.log('✅ Worker initialized successfully');

      console.log('🔄 Running OCR recognition on image (this may take 10-30 seconds)...');
      const result = await worker.recognize(blob);
      console.log('✅ OCR recognition complete');

      const extractedText = result.data.text;
      console.log('================================');
      console.log('✅ OCR EXTRACTION COMPLETE');
      console.log('================================');
      console.log('Raw text length:', extractedText.length);
      console.log('Raw extracted text:');
      console.log(extractedText);
      console.log('================================');

      if (!extractedText || extractedText.trim().length === 0) {
        console.warn('⚠️ OCR returned empty text');
        await worker.terminate();
        return null;
      }

      // Split text into lines for better analysis
      const lines = extractedText.split('\n');
      console.log('📊 Text breakdown by line:');
      lines.forEach((line, idx) => {
        if (line.trim()) {
          console.log(`  Line ${idx}: "${line}"`);
        }
      });
      console.log('================================');

      let sugarLevel = null;

      // Pattern 1: Look for "GLUCOSE" followed by a number (flexible spacing and delimiters)
      console.log('🔍 Testing Pattern 1: GLUCOSE keyword...');
      let glucosePattern = /glucose\s*(?:,\s*random|random)?\s*(?:,?\s*plasma)?\s*[:=\-\s]+(\d+(?:\.\d+)?)/gi;
      let matches = extractedText.match(glucosePattern);
      if (!matches) {
        // Try simpler pattern
        glucosePattern = /glucose[^0-9]*(\d+(?:\.\d+)?)/gi;
        matches = extractedText.match(glucosePattern);
      }
      console.log('  Pattern 1 result:', matches);
      if (matches && matches.length > 0) {
        for (const match of matches) {
          const numberMatch = match.match(/(\d+(?:\.\d+)?)/);
          if (numberMatch) {
            const value = parseFloat(numberMatch[1]);
            console.log(`  Testing value: ${value}`);
            if (value > 50 && value < 500) {
              sugarLevel = value;
              console.log('✅ MATCHED Pattern 1 - GLUCOSE keyword:', sugarLevel);
              await worker.terminate();
              return sugarLevel;
            }
          }
        }
      }

      // Pattern 2: Number + mg/dL
      console.log('🔍 Testing Pattern 2: mg/dL format...');
      const mgdlPattern = /(\d+(?:\.\d+)?)\s*(?:m\.?g\.?\s*\/\s*d\.?l\.?|mg\/dl|mgdl)/gi;
      matches = extractedText.match(mgdlPattern);
      console.log('  Pattern 2 result:', matches);
      if (matches && matches.length > 0) {
        for (const match of matches) {
          const numberMatch = match.match(/(\d+(?:\.\d+)?)/);
          if (numberMatch) {
            const value = parseFloat(numberMatch[1]);
            console.log(`  Testing value: ${value}`);
            if (value > 50 && value < 500) {
              sugarLevel = value;
              console.log('✅ MATCHED Pattern 2 - mg/dL:', sugarLevel);
              await worker.terminate();
              return sugarLevel;
            }
          }
        }
      }

      // Pattern 3: Look for severity context (high/very high/normal followed by number)
      console.log('🔍 Testing Pattern 3: Severity context...');
      const severityPattern = /(?:very\s+high|high|normal|low|result)[^0-9]*(\d{2,3}(?:\.\d+)?)/gi;
      matches = extractedText.match(severityPattern);
      console.log('  Pattern 3 result:', matches);
      if (matches && matches.length > 0) {
        for (const match of matches) {
          const numberMatch = match.match(/(\d+(?:\.\d+)?)/);
          if (numberMatch) {
            const value = parseFloat(numberMatch[1]);
            console.log(`  Testing value: ${value}`);
            if (value > 70 && value < 400) {
              sugarLevel = value;
              console.log('✅ MATCHED Pattern 3 - Severity context:', sugarLevel);
              await worker.terminate();
              return sugarLevel;
            }
          }
        }
      }

      // Pattern 4: Last resort - find ALL numbers and pick one in reasonable range
      console.log('🔍 Testing Pattern 4: Last resort - any reasonable number...');
      const allNumbers = extractedText.match(/\b(\d+(?:\.\d+)?)\b/g);
      console.log('  All numbers found:', allNumbers);
      if (allNumbers && allNumbers.length > 0) {
        // Prefer 3-digit numbers or numbers around 100-300
        for (const num of allNumbers) {
          const value = parseFloat(num);
          if (value >= 100 && value < 400) {
            sugarLevel = value;
            console.log('✅ MATCHED Pattern 4 - High-confidence number:', sugarLevel);
            await worker.terminate();
            return sugarLevel;
          }
        }
        // If no high-confidence match, accept lower ranges
        for (const num of allNumbers) {
          const value = parseFloat(num);
          if (value > 60 && value < 500) {
            sugarLevel = value;
            console.log('⚠️ MATCHED Pattern 4 - Fallback number:', sugarLevel);
            await worker.terminate();
            return sugarLevel;
          }
        }
      }

      console.warn('❌ NO MATCH - No sugar levels found in extracted text');
      await worker.terminate();
      return null;
    } catch (err) {
      console.error('❌ CRITICAL ERROR in OCR:', err);
      console.error('Error type:', err.name);
      console.error('Error message:', err.message);
      console.error('Error stack:', err.stack);
      if (worker) {
        try {
          console.log('🔌 Terminating worker due to error...');
          await worker.terminate();
          console.log('✅ Worker terminated');
        } catch (e) {
          console.error('Error terminating worker:', e);
        }
      }
      return null;
    }
  }

  async function analyzeAllReports() {
    setAnalyzing(true);
    setError(null);
    const results = {};
    const data = [];
    let processedCount = 0;
    let foundCount = 0;

    try {
      console.log('Starting analysis of', reports.length, 'reports');
      
      for (const report of reports) {
        let sugarLevel = null;
        console.log('Processing report:', report.fileName, 'Type:', report.fileType);

        try {
          if (report.fileType === 'application/pdf' && report.data) {
            console.log('Extracting from PDF:', report.fileName);
            sugarLevel = await extractSugarLevelFromPDF(report.data, report.id);
          } else if (report.fileType && report.fileType.startsWith('image/') && report.data) {
            // Use OCR for image files
            console.log('Analyzing image with OCR:', report.fileName);
            sugarLevel = await extractSugarLevelFromImage(report.data, report.id);
          }
        } catch (reportErr) {
          console.error('Error processing report:', report.fileName, reportErr);
        }

        processedCount++;
        
        if (sugarLevel !== null) {
          foundCount++;
          // Extract date from report
          const reportDate = report.createdAt?.toDate
            ? report.createdAt.toDate()
            : new Date(report.createdAt);

          const month = reportDate.toLocaleString('en-US', { month: 'short', year: 'numeric' });

          results[report.id] = sugarLevel;
          data.push({
            month,
            sugarLevel,
            date: reportDate,
            reportName: report.fileName,
          });

          // Update report with extracted sugar level
          try {
            await updateDoc(
              doc(db, 'profiles', user.uid, 'medical_reports', report.id),
              { extractedSugarLevel: sugarLevel, analyzedAt: new Date() }
            );
          } catch (updateErr) {
            console.error('Failed to update report:', updateErr);
          }
        }
      }

      console.log('Analysis complete. Found:', foundCount, 'out of', processedCount);

      // Sort by date
      data.sort((a, b) => a.date - b.date);
      setSugarData(data);
      setAnalysisResults(results);

      if (data.length === 0) {
        setError('⚠️ Automatic extraction did not find glucose values. Please use the manual entry form below to enter your glucose readings.');
      } else {
        setError(null);
      }
    } catch (err) {
      console.error('Analysis error:', err);
      setError(`Analysis error: ${err.message}. Please use manual entry below.`);
    } finally {
      setAnalyzing(false);
    }
  }

  async function addManualEntry() {
    if (!manualEntry || !manualEntry.sugarLevel || !manualEntry.reportId) {
      setError('Please select a report and enter a sugar level');
      return;
    }

    try {
      const report = reports.find((r) => r.id === manualEntry.reportId);
      if (!report) return;

      const reportDate = report.createdAt?.toDate
        ? report.createdAt.toDate()
        : new Date(report.createdAt);

      const month = reportDate.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      const newEntry = {
        month,
        sugarLevel: parseFloat(manualEntry.sugarLevel),
        date: reportDate,
        reportName: report.fileName,
      };

      // Add to data
      const updatedData = [...sugarData, newEntry];
      updatedData.sort((a, b) => a.date - b.date);
      setSugarData(updatedData);

      // Update report with manual entry
      await updateDoc(
        doc(db, 'profiles', user.uid, 'medical_reports', manualEntry.reportId),
        { extractedSugarLevel: parseFloat(manualEntry.sugarLevel), manuallyEntered: true, analyzedAt: new Date() }
      );

      setManualEntry(null);
      setError(null);
    } catch (err) {
      console.error('Error adding manual entry:', err);
      setError(`Failed to add entry: ${err.message}`);
    }
  }

  const containerStyle = {
    padding: '32px',
    maxWidth: '1200px',
    margin: '0 auto',
  };

  const headerStyle = {
    marginBottom: '32px',
  };

  const titleStyle = {
    fontSize: '28px',
    fontWeight: 800,
    color: '#111827',
    margin: '0 0 8px 0',
  };

  const subtitleStyle = {
    color: '#6b7280',
    margin: 0,
    fontSize: '14px',
  };

  const cardStyle = {
    background: '#fff',
    padding: '24px',
    borderRadius: '12px',
    border: '1px solid #eef2f7',
    marginBottom: '24px',
  };

  const buttonStyle = {
    backgroundColor: '#059669',
    color: '#fff',
    padding: '12px 24px',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'all 200ms',
  };

  const errorStyle = {
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '16px',
    border: '1px solid #fecaca',
  };

  const chartContainerStyle = {
    background: '#fff',
    padding: '24px',
    borderRadius: '12px',
    border: '1px solid #eef2f7',
    marginBottom: '24px',
  };

  const statsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
    marginTop: '24px',
  };

  const statBoxStyle = {
    background: '#f9fafb',
    padding: '16px',
    borderRadius: '8px',
    border: '1px solid #f3f4f6',
  };

  const statLabelStyle = {
    fontSize: '12px',
    color: '#6b7280',
    margin: 0,
    fontWeight: '600',
    textTransform: 'uppercase',
  };

  const statValueStyle = (value) => {
    let color = '#059669'; // Normal
    if (value > 200) color = '#ef4444'; // High
    else if (value > 140) color = '#f59e0b'; // Moderate

    return {
      fontSize: '24px',
      fontWeight: 'bold',
      color,
      margin: '8px 0 0 0',
    };
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <p style={{ color: '#6b7280' }}>Loading medical reports...</p>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <h2 style={titleStyle}>📊 Sugar Level Analysis</h2>
        <p style={subtitleStyle}>
          Track your blood sugar levels over time from your medical reports
        </p>
      </header>

      {error && <div style={errorStyle}>{error}</div>}

      {/* Information Box */}
      <div style={cardStyle}>
        <h3 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 12px 0' }}>
          📋 How to Add Glucose Readings
        </h3>
        <p style={{ color: '#6b7280', margin: 0, fontSize: '14px', lineHeight: '1.6' }}>
          Upload your medical reports in the <strong>"My Reports"</strong> tab, then use the form below to enter the glucose value. 
          Your readings will automatically track trends and update your health analytics.
        </p>
      </div>

      {/* Manual Entry Form - Always visible for easy data entry */}
      <div style={cardStyle}>
        <h3 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0' }}>
          📝 Manual Entry - Enter Glucose Values
        </h3>
        <p style={{ color: '#6b7280', margin: '0 0 16px 0', fontSize: '14px' }}>
          Manually enter glucose values from your medical reports to build your trend chart.
        </p>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
          {/* Option 1: Select from uploaded reports */}
          {reports.length > 0 && (
            <>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#6b7280', display: 'block', marginBottom: '6px' }}>
                  Select Your Report
                </label>
                <select
                  value={manualEntry?.reportId || ''}
                  onChange={(e) => {
                    const selectedReport = reports.find((r) => r.id === e.target.value);
                    setManualEntry({
                      ...manualEntry,
                      reportId: e.target.value,
                      reportName: selectedReport?.fileName || '',
                    });
                  }}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                  }}
                >
                  <option value="">-- Select a report --</option>
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fileName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#6b7280', display: 'block', marginBottom: '6px' }}>
                  Glucose Value (mg/dL)
                </label>
                <input
                  type="number"
                  min="30"
                  max="400"
                  placeholder="e.g., 245"
                  value={manualEntry?.sugarLevel || ''}
                  onChange={(e) => setManualEntry({ ...manualEntry, sugarLevel: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb',
                    fontSize: '14px',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  onClick={addManualEntry}
                  disabled={!manualEntry?.reportId || !manualEntry?.sugarLevel}
                  style={{
                    ...buttonStyle,
                    width: '100%',
                    opacity: !manualEntry?.reportId || !manualEntry?.sugarLevel ? 0.5 : 1,
                    cursor: !manualEntry?.reportId || !manualEntry?.sugarLevel ? 'not-allowed' : 'pointer',
                  }}
                >
                  ✅ Add Entry
                </button>
              </div>
            </>
          )}
          {reports.length === 0 && (
            <p style={{ color: '#9ca3af', fontSize: '14px', gridColumn: '1 / -1' }}>
              📌 Upload medical reports first in the "My Reports" tab to enable manual glucose entry.
            </p>
          )}
        </div>

        {/* Show entered data summary */}
        {sugarData.length > 0 && (
          <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '16px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 12px 0' }}>
              ✅ Entries Added ({sugarData.length})
            </h4>
            <div style={{ display: 'grid', gap: '8px' }}>
              {sugarData.map((entry, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px',
                    backgroundColor: '#f9fafb',
                    borderRadius: '6px',
                    border: '1px solid #f3f4f6',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', margin: 0 }}>
                      {entry.sugarLevel} mg/dL
                    </p>
                    <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' }}>
                      {entry.month} • {entry.reportName}
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      backgroundColor:
                        entry.sugarLevel > 140
                          ? '#fee2e2'
                          : entry.sugarLevel > 100
                            ? '#fef3c7'
                            : '#dcfce7',
                      color:
                        entry.sugarLevel > 140
                          ? '#991b1b'
                          : entry.sugarLevel > 100
                            ? '#92400e'
                            : '#166534',
                    }}
                  >
                    {entry.sugarLevel > 140 ? '🔴 High' : entry.sugarLevel > 100 ? '🟡 Moderate' : '🟢 Normal'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
              📄 Medical Reports Found: {reports.length}
            </h3>
            <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' }}>
              Upload more reports to track your glucose trends over time
            </p>
          </div>
        </div>
      </div>

      {sugarData.length > 0 ? (
        <>
          {/* Chart */}
          <div style={chartContainerStyle}>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 20px 0' }}>
              Sugar Level Trend (mg/dL)
            </h3>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={sugarData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis
                  label={{ value: 'Blood Sugar (mg/dL)', angle: -90, position: 'insideLeft' }}
                  domain={[0, 400]}
                  stroke="#6b7280"
                />
                <Tooltip
                  formatter={(value) => `${value.toFixed(0)} mg/dL`}
                  labelFormatter={(label) => `Month: ${label}`}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="sugarLevel"
                  stroke="#059669"
                  dot={{ fill: '#059669', r: 5 }}
                  activeDot={{ r: 7 }}
                  name="Blood Sugar Level"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>

            {/* Reference Lines Info */}
            <div
              style={{
                marginTop: '20px',
                padding: '16px',
                background: '#f9fafb',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#6b7280',
              }}
            >
              <p style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>📌 Reference Ranges:</p>
              <p style={{ margin: '4px 0' }}>
                🟢 <strong>Normal (Fasting):</strong> 70-100 mg/dL
              </p>
              <p style={{ margin: '4px 0' }}>
                🟡 <strong>Prediabetic:</strong> 101-140 mg/dL
              </p>
              <p style={{ margin: '4px 0' }}>
                🔴 <strong>Diabetic:</strong> 140+ mg/dL
              </p>
            </div>
          </div>

          {/* Statistics */}
          <div style={chartContainerStyle}>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
              Sugar Level Statistics
            </h3>
            <div style={statsGridStyle}>
              <div style={statBoxStyle}>
                <p style={statLabelStyle}>Average Sugar</p>
                <p
                  style={statValueStyle(
                    sugarData.reduce((sum, d) => sum + d.sugarLevel, 0) / sugarData.length
                  )}
                >
                  {(sugarData.reduce((sum, d) => sum + d.sugarLevel, 0) / sugarData.length).toFixed(0)} mg/dL
                </p>
              </div>

              <div style={statBoxStyle}>
                <p style={statLabelStyle}>Highest Level</p>
                <p style={statValueStyle(Math.max(...sugarData.map((d) => d.sugarLevel)))}>
                  {Math.max(...sugarData.map((d) => d.sugarLevel)).toFixed(0)} mg/dL
                </p>
              </div>

              <div style={statBoxStyle}>
                <p style={statLabelStyle}>Lowest Level</p>
                <p style={statValueStyle(Math.min(...sugarData.map((d) => d.sugarLevel)))}>
                  {Math.min(...sugarData.map((d) => d.sugarLevel)).toFixed(0)} mg/dL
                </p>
              </div>

              <div style={statBoxStyle}>
                <p style={statLabelStyle}>Reports Analyzed</p>
                <p style={statValueStyle(100)}>
                  {sugarData.length} / {reports.length}
                </p>
              </div>
            </div>
          </div>

          {/* Detailed Report List */}
          <div style={chartContainerStyle}>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0' }}>
              Analyzed Reports
            </h3>
            {sugarData.map((data, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px',
                  borderBottom: idx < sugarData.length - 1 ? '1px solid #f3f4f6' : 'none',
                }}
              >
                <div>
                  <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
                    {data.reportName}
                  </p>
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0 0' }}>
                    {data.month}
                  </p>
                </div>
                <div
                  style={{
                    background:
                      data.sugarLevel > 200
                        ? '#fee2e2'
                        : data.sugarLevel > 140
                        ? '#fef3c7'
                        : '#d1fae5',
                    color:
                      data.sugarLevel > 200
                        ? '#dc2626'
                        : data.sugarLevel > 140
                        ? '#b45309'
                        : '#059669',
                    padding: '8px 16px',
                    borderRadius: '20px',
                    fontWeight: 'bold',
                    fontSize: '14px',
                  }}
                >
                  {data.sugarLevel.toFixed(0)} mg/dL
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div
          style={{
            background: '#f9fafb',
            padding: '48px 32px',
            borderRadius: '12px',
            border: '2px dashed #e5e7eb',
            textAlign: 'center',
          }}
        >
          <p style={{ fontSize: '32px', margin: '0 0 16px 0' }}>📄</p>
          <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#6b7280', margin: 0 }}>
            No sugar levels extracted yet
          </p>
          <p style={{ fontSize: '12px', color: '#9ca3af', margin: '8px 0 0 0' }}>
            Upload PDF reports with blood sugar values and click "Analyze Sugar Levels"
          </p>
        </div>
      )}
    </div>
  );
}
