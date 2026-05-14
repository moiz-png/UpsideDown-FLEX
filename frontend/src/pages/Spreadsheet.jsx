import { useEffect, useRef, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import {
    AlertCircle,
    CheckCircle,
    Download,
    FileSpreadsheet,
    Loader2,
    Upload
} from 'lucide-react';

const Spreadsheet = () => {
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [spreadsheet, setSpreadsheet] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClass) {
            fetchSpreadsheet(selectedClass);
        } else {
            setSpreadsheet(null);
        }
    }, [selectedClass]);

    const fetchClasses = async () => {
        try {
            const res = await api.get('/classes');
            setClasses(res.data.data);
            if (res.data.data.length > 0) {
                setSelectedClass(res.data.data[0]._id);
            }
        } catch (err) {
            setError('Failed to load classes');
        }
    };

    const fetchSpreadsheet = async (classId) => {
        setError('');
        try {
            const res = await api.get(`/spreadsheets/${classId}`);
            setSpreadsheet(res.data.data);
        } catch (err) {
            setSpreadsheet(null);
        }
    };

    const handleUpload = async (event) => {
        event.preventDefault();
        if (!selectedClass || !selectedFile) return;

        setIsLoading(true);
        setError('');
        setMessage('');

        try {
            const buffer = await selectedFile.arrayBuffer();
            const res = await api.put(`/spreadsheets/${selectedClass}`, buffer, {
                headers: {
                    'Content-Type': selectedFile.type || 'application/octet-stream',
                    'X-File-Name': selectedFile.name
                }
            });

            setSpreadsheet(res.data.data);
            setSelectedFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
            setMessage('Spreadsheet uploaded successfully.');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to upload spreadsheet');
        } finally {
            setIsLoading(false);
        }
    };

    const downloadSpreadsheet = async () => {
        if (!selectedClass) return;
        setError('');

        try {
            const res = await api.get(`/spreadsheets/${selectedClass}/download`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${spreadsheet?.originalName?.replace(/\.(xls|xlsx)$/i, '') || 'attendance-sheet'}-updated.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to download spreadsheet');
        }
    };

    return (
        <Layout title="Spreadsheet">
            <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl">
                {message && (
                    <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex items-center space-x-3 shadow-sm">
                        <CheckCircle className="text-emerald-500 h-5 w-5" />
                        <p className="text-emerald-700 font-semibold text-sm">{message}</p>
                    </div>
                )}
                {error && (
                    <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-center space-x-3 shadow-sm">
                        <AlertCircle className="text-red-500 h-5 w-5" />
                        <p className="text-red-700 font-semibold text-sm">{error}</p>
                    </div>
                )}

                <div className="bg-white rounded-quyl border border-quyl-border shadow-sm overflow-hidden">
                    <div className="px-8 py-6 border-b border-quyl-border bg-slate-50/50 flex items-center justify-between gap-4">
                        <div className="flex items-center space-x-3">
                            <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center">
                                <FileSpreadsheet className="h-6 w-6 text-emerald-600" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-quyl-text">Spreadsheet</h3>
                                <p className="text-sm text-quyl-text-light font-medium">Upload the attendance sheet for a class.</p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleUpload} className="p-8 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-quyl-text uppercase tracking-widest ml-1">Class</label>
                                <select
                                    value={selectedClass}
                                    onChange={(event) => setSelectedClass(event.target.value)}
                                    className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 px-4 text-quyl-text font-bold focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all outline-none text-sm"
                                >
                                    <option value="">Select a class...</option>
                                    {classes.map((classItem) => (
                                        <option key={classItem._id} value={classItem._id}>{classItem.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-quyl-text uppercase tracking-widest ml-1">XLS / XLSX File</label>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xls,.xlsx"
                                    onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                                    className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-2.5 px-4 text-sm font-bold text-quyl-text file:mr-4 file:rounded-lg file:border-0 file:bg-quyl-purple-light file:px-4 file:py-2 file:text-sm file:font-bold file:text-quyl-purple"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                type="submit"
                                disabled={!selectedClass || !selectedFile || isLoading}
                                className="flex items-center justify-center space-x-2 bg-quyl-purple hover:bg-[#7C3AED] disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold px-5 py-3 rounded-xl transition-all shadow-lg shadow-quyl-purple/20"
                            >
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                                <span>Upload Sheet</span>
                            </button>

                            <button
                                type="button"
                                onClick={downloadSpreadsheet}
                                disabled={!spreadsheet}
                                className="flex items-center justify-center space-x-2 bg-white hover:bg-quyl-purple-light disabled:bg-slate-50 disabled:text-slate-300 text-quyl-purple font-bold px-5 py-3 rounded-xl transition-all border border-quyl-border"
                            >
                                <Download className="h-5 w-5" />
                                <span>Download Updated Sheet</span>
                            </button>
                        </div>
                    </form>
                </div>

                <div className="bg-white rounded-quyl border border-quyl-border shadow-sm p-6">
                    {spreadsheet ? (
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">File</p>
                                <p className="text-sm font-bold text-quyl-text truncate">{spreadsheet.originalName}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Sheet</p>
                                <p className="text-sm font-bold text-quyl-text">{spreadsheet.sheetName}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Roll Rows</p>
                                <p className="text-sm font-bold text-quyl-text">{spreadsheet.studentRows}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Last Date</p>
                                <p className="text-sm font-bold text-quyl-text">{spreadsheet.lastSessionDate || 'Not marked yet'}</p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center space-x-3 text-quyl-text-light">
                            <FileSpreadsheet className="h-5 w-5" />
                            <p className="text-sm font-bold">No spreadsheet uploaded for this class yet.</p>
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
};

export default Spreadsheet;
