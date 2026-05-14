import { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import {
    QrCode,
    History,
    BookOpen,
    ArrowRight,
    CheckCircle,
    XCircle,
    Loader2,
    Camera,
    RefreshCw,
    AlertCircle
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

const StudentDashboard = () => {
    const [classes, setClasses] = useState([]);
    const [availableClasses, setAvailableClasses] = useState([]);
    const [scanning, setScanning] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [cameras, setCameras] = useState([]);
    const [currentCameraIndex, setCurrentCameraIndex] = useState(0);
    const scannerRef = useRef(null);
    const scanInProgressRef = useRef(false);

    useEffect(() => {
        fetchEnrolledClasses();
        fetchAvailableClasses();
    }, []);

    const startScanner = async (cameraId) => {
        if (scannerRef.current) {
            await scannerRef.current.stop();
        }

        const html5QrCode = new Html5Qrcode("reader");
        scannerRef.current = html5QrCode;

        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
        };

        try {
            await html5QrCode.start(
                cameraId,
                config,
                onScanSuccess,
                onScanFailure
            );
        } catch (err) {
            console.error("Failed to start scanner", err);
            setError("Could not start camera. Please ensure permissions are granted.");
        }
    };

    const toggleScanner = async () => {
        if (scanning) {
            if (scannerRef.current) {
                await scannerRef.current.stop();
                scannerRef.current = null;
            }
            setScanning(false);
        } else {
            setScanning(true);
            try {
                const devices = await Html5Qrcode.getCameras();
                if (devices && devices.length > 0) {
                    setCameras(devices);
                    // Try to find a back camera that isn't ultrawide
                    // Usually the main back camera is labeled "camera 0" or doesn't have "wide"
                    let backCamIndex = devices.findIndex(d =>
                        d.label.toLowerCase().includes('back') ||
                        d.label.toLowerCase().includes('environment') ||
                        d.label.toLowerCase().includes('0')
                    );

                    // Default to the first back camera found, or just the first camera
                    const index = backCamIndex !== -1 ? backCamIndex : 0;
                    setCurrentCameraIndex(index);

                    // We need a small delay for the "reader" div to mount
                    setTimeout(() => startScanner(devices[index].id), 100);
                } else {
                    setError("No cameras found on this device.");
                    setScanning(false);
                }
            } catch (err) {
                setError("Camera permission denied or not available.");
                setScanning(false);
            }
        }
    };

    const switchCamera = async () => {
        if (cameras.length < 2) return;
        const nextIndex = (currentCameraIndex + 1) % cameras.length;
        setCurrentCameraIndex(nextIndex);
        await startScanner(cameras[nextIndex].id);
    };

    useEffect(() => {
        return () => {
            if (scannerRef.current) {
                scannerRef.current.stop().catch(err => console.error(err));
            }
        };
    }, []);

    const fetchEnrolledClasses = async () => {
        try {
            const res = await api.get('/classes');
            setClasses(res.data.data);
        } catch (err) {
            setError('Failed to fetch your enrolled classes');
        }
    };

    const fetchAvailableClasses = async () => {
        try {
            console.log('Fetching available classes...');
            const res = await api.get('/classes/available');
            console.log('Available classes response:', res.data);
            setAvailableClasses(res.data.data);
        } catch (err) {
            console.error('Failed to fetch available classes', err);
        }
    };

    const handleEnroll = async (classId) => {
        setIsLoading(true);
        setError('');
        setMessage('Enrolling in course...');
        try {
            await api.post(`/classes/${classId}/enroll`);
            setMessage('Successfully enrolled in course!');
            fetchEnrolledClasses();
            fetchAvailableClasses();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to enroll in course');
            setMessage('');
        } finally {
            setIsLoading(false);
        }
    };

    const onScanSuccess = async (decodedText) => {
        if (scanInProgressRef.current) return;

        scanInProgressRef.current = true;
        setScanning(false);
        setIsLoading(true);
        setMessage('Verifying your attendance...');
        setError('');

        if (scannerRef.current) {
            try {
                await scannerRef.current.stop();
            } catch (err) {
                console.error('Failed to stop scanner after QR scan', err);
            } finally {
                scannerRef.current = null;
            }
        }

        try {
            await api.post('/attendance/mark', { qrToken: decodedText });
            setMessage('Attendance Marked Successfully!');
        } catch (err) {
            setError(err.response?.data?.error || 'Validation failed. Please try again.');
            setMessage('');
        } finally {
            setIsLoading(false);
            scanInProgressRef.current = false;
        }
    };

    const onScanFailure = (err) => {};

    return (
        <Layout title="Student Dashboard">
            <div className="space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto">
                {/* Status Feedback */}
                {(message || error || isLoading) && (
                    <div className={`p-6 rounded-quyl border-2 flex items-center space-x-4 shadow-sm animate-in slide-in-from-top-4 duration-300 ${
                        error ? 'bg-red-50 border-red-100 text-red-700' : 'bg-emerald-50 border-emerald-100 text-emerald-700'
                    }`}>
                        {isLoading ? <Loader2 className="h-6 w-6 animate-spin text-quyl-purple" /> :
                         error ? <AlertCircle className="text-red-500 h-6 w-6" /> :
                         <CheckCircle className="text-emerald-500 h-6 w-6" />
                        }
                        <p className="font-bold">{isLoading ? message : (error || message)}</p>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Scanner Section */}
                    <div className="lg:col-span-7 order-2 lg:order-1">
                        <section className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-quyl-border overflow-hidden relative">
                            <div className="absolute top-0 left-0 w-full h-2 bg-quyl-purple"></div>
                            <div className="p-8 flex flex-col items-center justify-center text-center space-y-6">
                                {!scanning ? (
                                    <>
                                        <div className="w-24 h-24 bg-quyl-purple-light rounded-[2rem] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                            <Camera className="h-10 w-10 text-quyl-purple" />
                                        </div>
                                        <div className="space-y-2">
                                            <h3 className="text-2xl font-black text-quyl-text tracking-tight text-center">Ready to check-in?</h3>
                                            <p className="text-quyl-text-light font-medium max-w-xs mx-auto text-center leading-relaxed">
                                                Open your camera and scan the QR code displayed by your teacher to verify your attendance.
                                            </p>
                                        </div>
                                        <button
                                            onClick={toggleScanner}
                                            className="w-full bg-quyl-purple hover:bg-[#7C3AED] text-white font-extrabold py-5 rounded-[1.5rem] transition-all shadow-xl shadow-quyl-purple/20 flex justify-center items-center space-x-3 transform active:scale-[0.98]"
                                        >
                                            <QrCode className="h-6 w-6" />
                                            <span>Open Scanner</span>
                                        </button>
                                    </>
                                ) : (
                                    <div className="w-full space-y-6">
                                        <div className="relative">
                                            <div id="reader" className="w-full overflow-hidden rounded-[2rem] border-4 border-quyl-purple/20 bg-black aspect-square shadow-2xl"></div>
                                            <div className="absolute inset-0 border-[20px] border-black/5 rounded-[2rem] pointer-events-none"></div>
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                                <div className="w-48 h-48 border-2 border-quyl-purple/50 rounded-3xl animate-pulse"></div>
                                            </div>
                                        </div>

                                        <div className="flex gap-3">
                                            {cameras.length > 1 && (
                                                <button
                                                    onClick={switchCamera}
                                                    className="flex-1 bg-white border-2 border-quyl-purple text-quyl-purple font-bold py-4 rounded-2xl flex justify-center items-center space-x-2"
                                                >
                                                    <RefreshCw className="h-5 w-5" />
                                                    <span>Switch Camera</span>
                                                </button>
                                            )}
                                            <button
                                                onClick={toggleScanner}
                                                className="flex-1 bg-rose-50 border-2 border-rose-100 text-rose-600 font-bold py-4 rounded-2xl flex justify-center items-center space-x-2"
                                            >
                                                <span>Close</span>
                                            </button>
                                        </div>

                                        {cameras.length > 0 && (
                                            <p className="text-[10px] font-bold text-quyl-text-light uppercase tracking-widest text-center">
                                                Using: {cameras[currentCameraIndex].label || `Camera ${currentCameraIndex}`}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>

                    {/* Classes List */}
                    <div className="lg:col-span-5 order-1 lg:order-2 space-y-8">
                        {/* My Enrolled Classes */}
                        <section className="bg-white rounded-[2.5rem] shadow-sm border border-quyl-border overflow-hidden flex flex-col max-h-[400px]">
                            <div className="px-8 py-6 border-b border-quyl-border flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center space-x-3">
                                    <BookOpen className="text-amber-500 h-5 w-5" />
                                    <h3 className="font-bold text-quyl-text uppercase tracking-wider text-sm">My Courses</h3>
                                </div>
                                <span className="bg-white px-3 py-1 rounded-full border border-quyl-border text-[10px] font-black text-quyl-text-light">{classes.length}</span>
                            </div>

                            <div className="flex-1 p-6 space-y-4 overflow-y-auto custom-scrollbar">
                                {classes.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <History className="h-12 w-12 text-quyl-border mb-4" />
                                        <p className="text-quyl-text-light font-bold text-sm">No courses found.</p>
                                    </div>
                                ) : (
                                    classes.map((c, index) => (
                                        <div key={c._id} className="bg-quyl-bg p-5 rounded-quyl border border-quyl-border hover:border-quyl-purple/30 transition-all group cursor-default shadow-sm hover:shadow-md">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black ${
                                                    ['bg-rose-500', 'bg-amber-500', 'bg-emerald-500', 'bg-indigo-500'][index % 4]
                                                }`}>
                                                    {c.name.charAt(0)}
                                                </div>
                                                <ArrowRight className="h-4 w-4 text-quyl-border group-hover:text-quyl-purple transition-all" />
                                            </div>
                                            <h4 className="font-black text-quyl-text group-hover:text-quyl-purple transition-colors">{c.name}</h4>
                                            <p className="text-xs font-bold text-quyl-text-light mt-1 uppercase tracking-wide italic">Prof. {c.teacher?.name}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>

                        {/* Available for Enrollment */}
                        <section className="bg-white rounded-[2.5rem] shadow-sm border border-quyl-border overflow-hidden flex flex-col max-h-[400px]">
                            <div className="px-8 py-6 border-b border-quyl-border flex items-center justify-between bg-indigo-50/50">
                                <div className="flex items-center space-x-3">
                                    <History className="text-indigo-500 h-5 w-5" />
                                    <h3 className="font-bold text-quyl-text uppercase tracking-wider text-sm">Explore Courses</h3>
                                </div>
                                <span className="bg-white px-3 py-1 rounded-full border border-quyl-border text-[10px] font-black text-quyl-text-light">{availableClasses.length}</span>
                            </div>

                            <div className="flex-1 p-6 space-y-4 overflow-y-auto custom-scrollbar">
                                {availableClasses.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <History className="h-12 w-12 text-quyl-border mb-4" />
                                        <p className="text-quyl-text-light font-bold text-sm">No new courses available.</p>
                                    </div>
                                ) : (
                                    availableClasses.map((c, index) => (
                                        <div key={c._id} className="bg-white p-5 rounded-quyl border border-quyl-border hover:border-quyl-purple/30 transition-all group shadow-sm hover:shadow-md">
                                            <div className="flex items-center justify-between mb-3">
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black bg-indigo-500`}>
                                                    {c.name.charAt(0)}
                                                </div>
                                                <button
                                                    onClick={() => handleEnroll(c._id)}
                                                    className="text-xs font-black text-quyl-purple hover:underline uppercase tracking-tighter"
                                                >
                                                    Enroll Now
                                                </button>
                                            </div>
                                            <h4 className="font-black text-quyl-text">{c.name}</h4>
                                            <p className="text-xs font-bold text-quyl-text-light mt-1 uppercase tracking-wide italic">Prof. {c.teacher?.name}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default StudentDashboard;
