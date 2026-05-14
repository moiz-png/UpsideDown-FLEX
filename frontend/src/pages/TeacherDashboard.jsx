import { useState, useEffect } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import {
    Play,
    Clock,
    Timer,
    CheckCircle,
    AlertCircle,
    Loader2,
    Calendar,
    ChevronRight,
    QrCode as QrIcon,
    ArrowUpRight,
    Users,
    Zap
} from 'lucide-react';

const sortByRollNumber = (students = []) => (
    [...students].sort((a, b) => (
        String(a.rollNumber || a.email || '').localeCompare(
            String(b.rollNumber || b.email || ''),
            undefined,
            { numeric: true, sensitivity: 'base' }
        )
    ))
);

const TeacherDashboard = () => {
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [classDetails, setClassDetails] = useState(null);
    const [duration, setDuration] = useState(10);
    const [session, setSession] = useState(null);
    const [error, setError] = useState('');
    const [qrTimeLeft, setQrTimeLeft] = useState(0);
    const [sessionTimeLeft, setSessionTimeLeft] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const sortedEnrolledStudents = sortByRollNumber(classDetails?.students);

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClass) {
            fetchClassDetails();
        } else {
            setClassDetails(null);
        }
    }, [selectedClass]);

    useEffect(() => {
        let timer;
        if (session) {
            timer = setInterval(() => {
                fetchActiveSession();
            }, 5000);
        }
        return () => clearInterval(timer);
    }, [session, selectedClass]);

    useEffect(() => {
        if (!session) return;

        const countdown = setInterval(() => {
            setQrTimeLeft(prev => Math.max(prev - 1, 0));

            const end = new Date(session.endTime);
            const secondsLeft = Math.max(Math.floor((end - new Date()) / 1000), 0);
            setSessionTimeLeft(secondsLeft);

            if (secondsLeft === 0) {
                setSession(null);
                setQrTimeLeft(0);
            }
        }, 1000);

        return () => clearInterval(countdown);
    }, [session]);

    const getSecondsUntil = (dateValue) => {
        const target = new Date(dateValue);

        return Math.max(Math.floor((target - new Date()) / 1000), 0);
    };

    const formatDuration = (totalSeconds) => {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    };

    const applySession = (sessionData) => {
        setSession(sessionData);
        setQrTimeLeft(sessionData.expiresIn ?? getSecondsUntil(sessionData.tokenExpiry));
        setSessionTimeLeft(getSecondsUntil(sessionData.endTime));
    };

    const clearSession = () => {
        setSession(null);
        setQrTimeLeft(0);
        setSessionTimeLeft(0);
    };

    const fetchClasses = async () => {
        try {
            const res = await api.get('/classes');
            setClasses(res.data.data);
        } catch (err) {
            setError('Failed to fetch assigned classes');
        }
    };

    const fetchClassDetails = async () => {
        try {
            const res = await api.get(`/classes/${selectedClass}`);
            setClassDetails(res.data.data);
        } catch (err) {
            console.error('Failed to fetch class details', err);
        }
    };

    const fetchActiveSession = async () => {
        if (!selectedClass) return;
        try {
            const res = await api.get(`/sessions/active/${selectedClass}`);
            applySession(res.data.data);
        } catch (err) {
            clearSession();
        }
    };

    const startSession = async () => {
        if (!selectedClass) return;
        setIsLoading(true);
        setError('');
        try {
            const res = await api.post('/sessions/start', {
                classId: selectedClass,
                durationMinutes: duration
            });
            applySession(res.data.data);
        } catch (err) {
            const errorMsg = err.response?.data?.error || 'Failed to start session';
            setError(errorMsg);

            // If a session is already active, try to fetch it instead
            if (errorMsg === 'A session is already active for this class') {
                try {
                    const activeRes = await api.get(`/sessions/active/${selectedClass}`);
                    applySession(activeRes.data.data);
                    setError(''); // Clear the error since we recovered
                } catch (fetchErr) {
                    console.error('Could not recover active session', fetchErr);
                }
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Layout title="Attendance Session">
            <div className="space-y-8 animate-in fade-in duration-500">
                {/* Header Section */}
                <div className="bg-white p-8 rounded-quyl shadow-sm border border-quyl-border flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-quyl-purple/5 rounded-full -mr-16 -mt-16"></div>
                    <div className="space-y-1 relative z-10">
                        <h2 className="text-2xl font-bold text-quyl-text">Secure Session Control</h2>
                        <p className="text-quyl-text-light font-medium">Broadcast rotating QR codes for real-time validation.</p>
                    </div>
                    <div className="flex items-center space-x-3 bg-quyl-purple-light px-5 py-2.5 rounded-2xl border border-quyl-purple/10 relative z-10">
                        <Calendar className="h-5 w-5 text-quyl-purple" />
                        <span className="text-sm font-bold text-quyl-purple">
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                        </span>
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-center space-x-3 animate-in slide-in-from-top-4 duration-300">
                        <AlertCircle className="text-red-500 h-5 w-5" />
                        <p className="text-red-700 font-bold text-sm">{error}</p>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left Panel: Configuration */}
                    <div className="lg:col-span-4 space-y-6">
                        <div className="bg-white rounded-quyl shadow-sm border border-quyl-border overflow-hidden">
                            <div className="px-6 py-5 border-b border-quyl-border flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center space-x-2">
                                    <Zap className="text-amber-500 h-5 w-5" />
                                    <h3 className="font-bold text-quyl-text text-sm uppercase tracking-wider">Quick Setup</h3>
                                </div>
                            </div>
                            <div className="p-6 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-quyl-text uppercase tracking-widest ml-1">Target Class</label>
                                    <select
                                        value={selectedClass}
                                        onChange={(e) => setSelectedClass(e.target.value)}
                                        className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 px-4 text-quyl-text font-bold focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all appearance-none cursor-pointer outline-none text-sm"
                                        disabled={session}
                                    >
                                        <option value="">Select a course...</option>
                                        {classes.map(c => (
                                            <option key={c._id} value={c._id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-quyl-text uppercase tracking-widest ml-1 text-right block">Duration</label>
                                    <div className="flex items-center bg-quyl-bg border border-quyl-border rounded-xl p-1">
                                        {[10, 15, 20].map((val) => (
                                            <button
                                                key={val}
                                                onClick={() => setDuration(val)}
                                                disabled={session}
                                                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                                                    duration === val
                                                    ? 'bg-white text-quyl-purple shadow-sm border border-quyl-border'
                                                    : 'text-quyl-text-light hover:text-quyl-text'
                                                }`}
                                            >
                                                {val}m
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    onClick={startSession}
                                    disabled={!selectedClass || session || isLoading}
                                    className="w-full bg-quyl-purple hover:bg-[#7C3AED] disabled:bg-slate-100 disabled:text-slate-400 text-white font-extrabold py-4 rounded-xl transition-all shadow-lg shadow-quyl-purple/20 flex justify-center items-center space-x-3 transform active:scale-[0.98]"
                                >
                                    {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>
                                        <Play className="h-4 w-4 fill-current" />
                                        <span>Start Session</span>
                                    </>}
                                </button>

                                {session && (
                                    <button
                                        onClick={async () => {
                                            if (window.confirm('Are you sure you want to end this session early?')) {
                                                try {
                                                    await api.put(`/sessions/end/${session._id}`);
                                                    clearSession();
                                                } catch (err) {
                                                    setError('Failed to end session');
                                                }
                                            }
                                        }}
                                        className="w-full bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold py-3 rounded-xl transition-all border border-rose-200 flex justify-center items-center space-x-2"
                                    >
                                        <span>End Session Early</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Status Stats Cards */}
                        <div className="bg-[#F0FDF4] p-6 rounded-quyl border border-[#DCFCE7] shadow-sm flex items-center justify-between">
                            <div>
                                <p className="text-sm font-bold text-[#15803D] uppercase tracking-wider mb-1">Status</p>
                                <p className="text-2xl font-black text-[#166534]">{session ? 'Broadcasting' : 'Idle'}</p>
                            </div>
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${session ? 'bg-[#4ADE80] text-white animate-pulse' : 'bg-white text-[#4ADE80]'}`}>
                                <CheckCircle className="h-6 w-6" />
                            </div>
                        </div>

                        {/* Enrolled Students List */}
                        {classDetails && (
                            <div className="bg-white rounded-quyl shadow-sm border border-quyl-border overflow-hidden">
                                <div className="px-6 py-5 border-b border-quyl-border flex items-center justify-between bg-indigo-50/50">
                                    <div className="flex items-center space-x-2">
                                        <Users className="text-indigo-500 h-5 w-5" />
                                        <h3 className="font-bold text-quyl-text text-sm uppercase tracking-wider">Enrolled Students</h3>
                                    </div>
                                    <span className="bg-white px-3 py-1 rounded-full border border-quyl-border text-[10px] font-black text-quyl-text-light">
                                        {classDetails.students?.length || 0}
                                    </span>
                                </div>
                                <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar">
                                    {classDetails.students?.length === 0 ? (
                                        <p className="text-xs font-bold text-quyl-text-light text-center py-4 italic">No students enrolled yet.</p>
                                    ) : (
                                        sortedEnrolledStudents.map((student) => (
                                            <div key={student._id} className="flex items-center space-x-3 p-3 bg-quyl-bg rounded-xl border border-quyl-border">
                                                <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 font-black text-xs">
                                                    {student.name.charAt(0)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-bold text-quyl-text truncate">{student.name}</p>
                                                    <p className="text-[10px] font-medium text-quyl-text-light truncate">{student.rollNumber || student.email}</p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Panel: QR Display */}
                    <div className="lg:col-span-8">
                        {session ? (
                            <div className="bg-white rounded-quyl shadow-lg border-2 border-quyl-purple/10 overflow-hidden animate-in zoom-in-95 duration-500">
                                <div className="px-8 py-6 border-b border-quyl-border flex items-center justify-between bg-quyl-purple-light/50">
                                    <div className="flex items-center space-x-3">
                                        <div className="w-10 h-10 bg-quyl-purple rounded-xl flex items-center justify-center shadow-md shadow-quyl-purple/20">
                                            <QrIcon className="text-white h-5 w-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-quyl-text">Live QR Code</h3>
                                            <p className="text-[10px] font-bold text-quyl-purple uppercase tracking-[0.2em]">Validated Session</p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-2xl border border-quyl-border shadow-sm">
                                            <Timer className={`h-5 w-5 ${qrTimeLeft < 5 ? 'text-red-500 animate-bounce' : 'text-quyl-purple'}`} />
                                            <div className="text-left">
                                                <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">QR</p>
                                                <span className={`text-lg font-black font-mono ${qrTimeLeft < 5 ? 'text-red-600' : 'text-quyl-text'}`}>
                                                    00:{qrTimeLeft < 10 ? `0${qrTimeLeft}` : qrTimeLeft}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-2xl border border-quyl-border shadow-sm">
                                            <Clock className={`h-5 w-5 ${sessionTimeLeft < 60 ? 'text-amber-500' : 'text-emerald-600'}`} />
                                            <div className="text-left">
                                                <p className="text-[10px] font-black text-quyl-text-light uppercase tracking-widest">Session</p>
                                                <span className={`text-lg font-black font-mono ${sessionTimeLeft < 60 ? 'text-amber-600' : 'text-quyl-text'}`}>
                                                    {formatDuration(sessionTimeLeft)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-12 flex flex-col items-center justify-center text-center space-y-8">
                                    <div className="relative group">
                                        <div className="absolute -inset-4 bg-gradient-to-tr from-quyl-purple to-quyl-accent rounded-[2.5rem] opacity-20 blur-xl group-hover:opacity-30 transition-opacity"></div>
                                        <div className="relative p-6 bg-white rounded-[2rem] shadow-2xl border border-quyl-border">
                                            <img
                                                src={session.qrCode}
                                                alt="Attendance QR"
                                                className="w-64 h-64 md:w-80 md:h-80 object-contain rounded-xl"
                                            />
                                        </div>
                                        <div className="absolute top-0 right-0 -mr-4 -mt-4 w-12 h-12 bg-white rounded-2xl shadow-lg border border-quyl-border flex items-center justify-center">
                                            <ArrowUpRight className="h-6 w-6 text-quyl-purple" />
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <h4 className="text-2xl font-black text-quyl-text tracking-tight">Rotating Security Token</h4>
                                        <p className="text-quyl-text-light font-medium max-w-md mx-auto leading-relaxed">
                                            Ask students to scan this code from their <span className="text-quyl-purple font-bold italic underline decoration-quyl-purple/30 underline-offset-4">Student Dashboard</span>. The code refreshes every 20 seconds.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 w-full max-w-sm pt-4">
                                        <div className="bg-quyl-bg/80 p-4 rounded-2xl border border-quyl-border">
                                            <p className="text-[10px] text-quyl-text-light uppercase font-black tracking-widest mb-1">Session ID</p>
                                            <p className="text-sm font-black text-quyl-text font-mono">#{session._id.slice(-6)}</p>
                                        </div>
                                        <div className="bg-quyl-bg/80 p-4 rounded-2xl border border-quyl-border">
                                            <p className="text-[10px] text-quyl-text-light uppercase font-black tracking-widest mb-1">Participants</p>
                                            <div className="flex items-center justify-center space-x-2">
                                                <Users className="h-4 w-4 text-quyl-purple" />
                                                <p className="text-sm font-black text-quyl-text">Live View</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full min-h-[500px] bg-white rounded-quyl border-2 border-dashed border-quyl-border flex flex-col items-center justify-center p-12 text-center group transition-colors hover:border-quyl-purple/20">
                                <div className="bg-quyl-bg p-8 rounded-[2rem] border border-quyl-border shadow-inner mb-6 group-hover:scale-110 transition-transform">
                                    <QrIcon className="h-20 w-20 text-quyl-border group-hover:text-quyl-purple/30 transition-colors" />
                                </div>
                                <h3 className="text-2xl font-black text-quyl-text tracking-tight">Ready to start?</h3>
                                <p className="text-quyl-text-light font-medium max-w-xs mx-auto mt-2 leading-relaxed">
                                    Choose your course and duration from the left panel to generate your first rotating QR code.
                                </p>
                                <div className="flex items-center space-x-3 mt-8 text-quyl-text-light font-bold text-xs uppercase tracking-[0.2em]">
                                    <span>Select</span>
                                    <ChevronRight className="h-4 w-4" />
                                    <span>Start</span>
                                    <ChevronRight className="h-4 w-4" />
                                    <span>Scan</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default TeacherDashboard;
