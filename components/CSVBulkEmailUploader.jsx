import React, { useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, Send, Loader2, FileSpreadsheet } from 'lucide-react';

export default function CSVBulkEmailUploader() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
    }
  };

  const handleUploadAndSend = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:5000/api/admin/bulk-upload-send', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to dispatch emails');

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 bg-white rounded-2xl shadow-xl border border-slate-100 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Google Form CSV & Email Dispatch</h2>
          <p className="text-xs text-slate-500">Super Admin Portal &bull; National Star Party</p>
        </div>
        <span className="text-xs font-semibold bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full border border-indigo-100">
          Univermail Engine
        </span>
      </div>

      <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center bg-slate-50 hover:bg-slate-100/60 transition cursor-pointer">
        <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" id="csvInput" />
        <label htmlFor="csvInput" className="cursor-pointer space-y-2 block">
          <FileSpreadsheet className="w-12 h-12 text-indigo-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">{file ? file.name : "Choose Google Form Exported CSV File"}</p>
          <p className="text-xs text-slate-400">Click to browse or drop CSV file here</p>
        </label>
      </div>

      {file && !loading && (
        <button onClick={handleUploadAndSend} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 transition">
          <Send className="w-4 h-4" /> Generate QRs & Dispatch Emails
        </button>
      )}

      {loading && (
        <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-xl text-center space-y-2">
          <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mx-auto" />
          <p className="text-sm font-bold text-indigo-950">Generating QRs & Sending Emails...</p>
          <p className="text-xs text-indigo-600">Please keep this tab open while processing.</p>
        </div>
      )}

      {result && (
        <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl space-y-3 text-emerald-950">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <h4 className="font-bold text-sm">Completed Successfully!</h4>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs font-semibold">
            <div className="bg-white p-2.5 rounded-lg border border-emerald-100 shadow-sm"><p className="text-slate-400">Total</p><p className="text-base text-slate-800 font-bold">{result.totalProcessed}</p></div>
            <div className="bg-white p-2.5 rounded-lg border border-emerald-100 shadow-sm"><p className="text-slate-400">Success</p><p className="text-base text-emerald-600 font-bold">{result.successCount}</p></div>
            <div className="bg-white p-2.5 rounded-lg border border-emerald-100 shadow-sm"><p className="text-slate-400">Failed</p><p className="text-base text-rose-600 font-bold">{result.failureCount}</p></div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center gap-2 text-rose-900 text-sm font-semibold">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" /><span>{error}</span>
        </div>
      )}
    </div>
  );
}