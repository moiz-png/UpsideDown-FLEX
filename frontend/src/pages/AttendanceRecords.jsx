import { useState, useEffect } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import {
    Calendar,
    BookOpen,
    CheckCircle,
    XCircle,
    Search,
    Loader2,
    AlertCircle,
    Percent,
    Edit3,
    Save,
    X
} from 'lucide-react';

const sortRecordsByRollNumber = (records = []) => (
    [...records].sort((a, b) => (
        String(a.studentId?.rollNumber || a.studentId?.email || '').localeCompare(
            String(b.studentId?.rollNumber || b.studentId?.email || ''),
            undefined,
            { numeric: true, sensitivity: 'base' }
        )
    ))
);

const AttendanceRecords = () => {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [records, setRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [isEditingRoster, setIsEditingRoster] = useState(false);
    const [pendingStatuses, setPendingStatuses] = useState({});
    const [isSavingRoster, setIsSavingRoster] = useState(false);

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClass) {
            fetchRecords();
        } else {
            setRecords([]);
        }
        setIsEditingRoster(false);
        setPendingStatuses({});
    }, [selectedClass]);

    const fetchClasses = async () => {
        try {
            const res = await api.get('/classes');
            setClasses(res.data.data);
            if (res.data.data.length > 0) {
                setSelectedClass(res.data.data[0]._id);
            }
        } catch (err) {
            setError('Failed to load courses.');
        }
    };

    const fetchRecords = async () => {
        setIsLoading(true);
        setError('');
        try {
            const res = await api.get(`/attendance/${selectedClass}`);
            setRecords(res.data.data);
        } catch (err) {
            setError('Failed to load attendance records.');
        } finally {
            setIsLoading(false);
        }
    };

    const startRosterEdit = () => {
        setPendingStatuses({});
        setIsEditingRoster(true);
    };

    const cancelRosterEdit = () => {
        setPendingStatuses({});
        setIsEditingRoster(false);
    };

    const handleStatusDraftChange = (recordId, status) => {
        const originalStatus = records.find((record) => record._id === recordId)?.status;

        setPendingStatuses((currentStatuses) => {
            const nextStatuses = { ...currentStatuses };

            if (status === originalStatus) {
                delete nextStatuses[recordId];
            } else {
                nextStatuses[recordId] = status;
            }

            return nextStatuses;
        });
    };

    const saveRosterChanges = async () => {
        const changes = Object.entries(pendingStatuses);
        if (changes.length === 0) {
            setIsEditingRoster(false);
            return;
        }

        setIsSavingRoster(true);
        setError('');
        try {
            const updatedRecords = await Promise.all(
                changes.map(([recordId, status]) => (
                    api.put(`/attendance/${recordId}/status`, { status })
                ))
            );
            const updatedById = new Map(updatedRecords.map((res) => [res.data.data._id, res.data.data]));

            setRecords((currentRecords) => (
                currentRecords.map((record) => updatedById.get(record._id) || record)
            ));
            setPendingStatuses({});
            setIsEditingRoster(false);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save attendance changes.');
        } finally {
            setIsSavingRoster(false);
        }
    };

    const getRecordDateKey = (record) => {
        if (record.attendanceDate) return record.attendanceDate;
        if (!record.timestamp) return '';

        const date = new Date(record.timestamp);
        if (Number.isNaN(date.getTime())) return '';

        return date.toLocaleDateString('en-CA');
    };

    const getAvailableDates = (recordsList) => (
        [...new Set(recordsList.map(getRecordDateKey).filter(Boolean))]
            .sort((a, b) => b.localeCompare(a))
    );

    const formatDateLabel = (dateKey) => {
        const date = new Date(`${dateKey}T00:00:00`);
        if (Number.isNaN(date.getTime())) return dateKey;

        return date.toLocaleDateString([], {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const dateOptions = user?.role === 'student' ? [] : getAvailableDates(records);
    const activeDate = selectedDate && dateOptions.includes(selectedDate)
        ? selectedDate
        : dateOptions[0] || '';
    const dateFilteredRecords = user?.role === 'student'
        ? records
        : records.filter(record => getRecordDateKey(record) === activeDate);

    const filteredRecords = dateFilteredRecords.filter(record =>
        user?.role === 'student'
        ? true // Students only see their own records anyway
        : record.studentId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          record.studentId?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          record.studentId?.rollNumber?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const studentPresentCount = filteredRecords.filter(record => record.status === 'present').length;
    const attendancePercentage = filteredRecords.length > 0
        ? Math.round((studentPresentCount / filteredRecords.length) * 100)
        : 0;
    const teacherPresentCount = dateFilteredRecords.filter(record => record.status === 'present').length;
    const teacherAbsentCount = dateFilteredRecords.filter(record => record.status === 'absent').length;
    const displayRecords = user?.role === 'student'
        ? filteredRecords
        : sortRecordsByRollNumber(filteredRecords);
    const pendingChangeCount = Object.keys(pendingStatuses).length;

    return (
        <Layout title="Attendance Records">
            <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto">
                {/* Filters Header */}
                <div className="bg-white p-6 rounded-[2rem] border border-quyl-border shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="flex items-center space-x-4 w-full md:w-auto">
                        <div className="w-10 h-10 bg-quyl-purple-light rounded-xl flex items-center justify-center">
                            <BookOpen className="h-5 w-5 text-quyl-purple" />
                        </div>
                        {user?.role !== 'student' && (
                            <select
                                value={activeDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="bg-quyl-bg border border-quyl-border rounded-xl px-4 py-2.5 font-bold text-quyl-text focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 transition-all cursor-pointer"
                                disabled={dateOptions.length === 0}
                            >
                                {dateOptions.length === 0 ? (
                                    <option value="">No dates</option>
                                ) : (
                                    dateOptions.map(dateKey => (
                                        <option key={dateKey} value={dateKey}>{formatDateLabel(dateKey)}</option>
                                    ))
                                )}
                            </select>
                        )}
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="bg-quyl-bg border border-quyl-border rounded-xl px-4 py-2.5 font-bold text-quyl-text focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 transition-all cursor-pointer"
                        >
                            {classes.map(c => (
                                <option key={c._id} value={c._id}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    {user?.role !== 'student' && (
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-quyl-text-light" />
                            <input
                                type="text"
                                placeholder="Search student name..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-quyl-bg border border-quyl-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 transition-all"
                            />
                        </div>
                    )}
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-center space-x-3 text-red-700">
                        <AlertCircle className="h-5 w-5" />
                        <p className="font-bold text-sm">{error}</p>
                    </div>
                )}

                {user?.role === 'student' ? (
                    <div className="bg-white p-6 rounded-[2rem] border border-quyl-border shadow-sm">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center space-x-4">
                                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
                                    <Percent className="h-5 w-5 text-emerald-600" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Attendance Percentage</p>
                                    <p className="text-sm font-bold text-quyl-text">
                                        {studentPresentCount} present out of {filteredRecords.length} marked sessions
                                    </p>
                                </div>
                            </div>
                            <span className="text-2xl font-black text-emerald-600">{attendancePercentage}%</span>
                        </div>
                        <div className="w-full bg-quyl-border h-2 rounded-full mt-4 overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${attendancePercentage}%` }}></div>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white p-6 rounded-[2rem] border border-quyl-border shadow-sm flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
                                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Present Students</p>
                                    <p className="text-sm font-bold text-quyl-text">{activeDate ? formatDateLabel(activeDate) : 'Selected date'}</p>
                                </div>
                            </div>
                            <span className="text-3xl font-black text-emerald-600">{teacherPresentCount}</span>
                        </div>
                        <div className="bg-white p-6 rounded-[2rem] border border-quyl-border shadow-sm flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                                    <XCircle className="h-5 w-5 text-red-600" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Absent Students</p>
                                    <p className="text-sm font-bold text-quyl-text">{dateFilteredRecords.length} total records</p>
                                </div>
                            </div>
                            <span className="text-3xl font-black text-red-600">{teacherAbsentCount}</span>
                        </div>
                    </div>
                )}

                {/* Records List */}
                <div className="bg-white rounded-[2.5rem] border border-quyl-border shadow-sm overflow-hidden">
                    <div className="px-8 py-6 border-b border-quyl-border flex items-center justify-between bg-slate-50/50">
                        <div className="flex items-center gap-3">
                            <h3 className="font-bold text-quyl-text uppercase tracking-widest text-xs">
                                {user?.role === 'student' ? 'My Check-ins' : 'Class Roster Activity'}
                            </h3>
                            {user?.role !== 'student' && (
                                isEditingRoster ? (
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={saveRosterChanges}
                                            disabled={isSavingRoster}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 text-[10px] font-black uppercase tracking-widest disabled:opacity-60"
                                        >
                                            {isSavingRoster ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                            Save{pendingChangeCount > 0 ? ` ${pendingChangeCount}` : ''}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={cancelRosterEdit}
                                            disabled={isSavingRoster}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-quyl-text-light border border-quyl-border text-[10px] font-black uppercase tracking-widest disabled:opacity-60"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={startRosterEdit}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-quyl-purple border border-quyl-border text-[10px] font-black uppercase tracking-widest hover:bg-quyl-purple-light transition-colors"
                                    >
                                        <Edit3 className="h-3.5 w-3.5" />
                                        Edit
                                    </button>
                                )
                            )}
                        </div>
                        <span className="bg-white px-3 py-1 rounded-full border border-quyl-border text-[10px] font-black text-quyl-text-light">
                            {displayRecords.length} Records
                        </span>
                    </div>

                    <div className="p-0">
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center py-20 space-y-4">
                                <Loader2 className="h-10 w-10 animate-spin text-quyl-purple" />
                                <p className="text-quyl-text-light font-bold text-sm">Loading records...</p>
                            </div>
                        ) : displayRecords.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-quyl-bg/50">
                                            {user?.role !== 'student' && <th className="px-8 py-4 text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Student</th>}
                                            <th className="px-8 py-4 text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Date & Time</th>
                                            <th className="px-8 py-4 text-[10px] font-black text-quyl-text-light uppercase tracking-widest text-right">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-quyl-border">
                                        {displayRecords.map((record) => (
                                            <tr key={record._id} className="hover:bg-quyl-bg/30 transition-colors group">
                                                {user?.role !== 'student' && (
                                                    <td className="px-8 py-5">
                                                        <div className="flex items-center space-x-3">
                                                            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 font-black text-xs">
                                                                {record.studentId?.name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-bold text-quyl-text">{record.studentId?.name}</p>
                                                                <p className="text-[10px] font-medium text-quyl-text-light">{record.studentId?.rollNumber || record.studentId?.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                )}
                                                <td className="px-8 py-5">
                                                    <div className="flex items-center space-x-2 text-sm font-bold text-quyl-text">
                                                        <Calendar className="h-4 w-4 text-quyl-purple/50" />
                                                        <span>{new Date(record.timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-5 text-right">
                                                    {user?.role === 'student' || !isEditingRoster ? (
                                                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${
                                                            record.status === 'present'
                                                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                                : 'bg-red-50 text-red-600 border-red-100'
                                                        }`}>
                                                            {record.status === 'present' ? (
                                                                <CheckCircle className="h-3 w-3 mr-1.5" />
                                                            ) : (
                                                                <XCircle className="h-3 w-3 mr-1.5" />
                                                            )}
                                                            {record.status}
                                                        </span>
                                                    ) : (
                                                        <select
                                                            value={pendingStatuses[record._id] || record.status}
                                                            onChange={(e) => handleStatusDraftChange(record._id, e.target.value)}
                                                            disabled={isSavingRoster}
                                                            className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-tighter border outline-none cursor-pointer disabled:opacity-60 ${
                                                                (pendingStatuses[record._id] || record.status) === 'present'
                                                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                                    : 'bg-red-50 text-red-600 border-red-100'
                                                            }`}
                                                        >
                                                            <option value="present">Present</option>
                                                            <option value="absent">Absent</option>
                                                        </select>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center">
                                    <Calendar className="h-8 w-8 text-slate-200" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-quyl-text">No records found</h4>
                                    <p className="text-sm text-quyl-text-light max-w-xs mx-auto">Attendance data for this course will appear here once students start checking in.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default AttendanceRecords;
