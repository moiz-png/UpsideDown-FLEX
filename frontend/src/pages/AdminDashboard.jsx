import { useState, useEffect } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import {
    Users,
    BookOpen,
    UserPlus,
    PlusCircle,
    Mail,
    User as UserIcon,
    Lock,
    Eye,
    EyeOff,
    CheckCircle,
    AlertCircle,
    Loader2,
    Briefcase,
    GraduationCap,
    ChevronDown
} from 'lucide-react';

const AdminDashboard = () => {
    const [classes, setClasses] = useState([]);
    const [teachers, setTeachers] = useState([]);

    // User Form State
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [rollNumber, setRollNumber] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('student');

    // Class Form State
    const [className, setClassName] = useState('');
    const [teacherId, setTeacherId] = useState('');

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [resClasses, resTeachers] = await Promise.all([
                api.get('/classes'),
                api.get('/auth/teachers')
            ]);
            setClasses(resClasses.data.data);
            setTeachers(resTeachers.data.data);
        } catch (err) {
            setError('Failed to fetch data');
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setIsLoading(true);
        try {
            const payload = role === 'student'
                ? { name, rollNumber, password, role }
                : { name, email, password, role };

            await api.post('/auth/register', payload);
            setMessage(`User ${name} created successfully!`);
            setName(''); setEmail(''); setRollNumber(''); setPassword('');
            if (role === 'teacher') fetchData();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create user');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateClass = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setIsLoading(true);
        try {
            await api.post('/classes', { name: className, teacherId });
            setMessage(`Class ${className} created successfully!`);
            setClassName(''); setTeacherId('');
            fetchData();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create class');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Layout title="Admin Overview">
            <div className="space-y-8 animate-in fade-in duration-500">
                {/* Status Messages */}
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

                {/* Stats Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-[#FFF8F1] p-6 rounded-quyl border border-[#FFE7D1] flex items-center justify-between shadow-sm hover:shadow-md transition-all">
                        <div className="space-y-1">
                            <p className="text-3xl font-extrabold text-[#9A5B1E]">{classes.length}</p>
                            <p className="text-sm font-bold text-[#B87C3E]">Total Classes</p>
                        </div>
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-[#E4A15D] shadow-sm">
                            <BookOpen className="h-6 w-6" />
                        </div>
                    </div>
                    <div className="bg-[#F0FDF4] p-6 rounded-quyl border border-[#DCFCE7] flex items-center justify-between shadow-sm hover:shadow-md transition-all">
                        <div className="space-y-1">
                            <p className="text-3xl font-extrabold text-[#166534]">Active</p>
                            <p className="text-sm font-bold text-[#15803D]">System Status</p>
                        </div>
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-[#4ADE80] shadow-sm">
                            <CheckCircle className="h-6 w-6" />
                        </div>
                    </div>
                    <div className="bg-[#F5F3FF] p-6 rounded-quyl border border-[#EDE9FE] flex items-center justify-between shadow-sm hover:shadow-md transition-all">
                        <div className="space-y-1">
                            <p className="text-3xl font-extrabold text-quyl-purple">Admin</p>
                            <p className="text-sm font-bold text-quyl-accent tracking-wide uppercase">Level Access</p>
                        </div>
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-quyl-purple shadow-sm">
                            <Users className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* User Creation Section */}
                    <div className="bg-white rounded-quyl shadow-sm border border-quyl-border overflow-hidden">
                        <div className="px-8 py-6 border-b border-quyl-border flex items-center space-x-3 bg-slate-50/50">
                            <UserPlus className="text-quyl-purple h-6 w-6" />
                            <h3 className="text-xl font-bold text-quyl-text">Account Management</h3>
                        </div>
                        <form onSubmit={handleCreateUser} className="p-8 space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-quyl-text ml-1">Full Name</label>
                                <div className="relative group">
                                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light group-focus-within:text-quyl-purple transition-colors" />
                                    <input
                                        type="text"
                                        placeholder="e.g. John Doe"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                        className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-quyl-text ml-1">
                                    {role === 'student' ? 'Roll Number' : 'Email Address'}
                                </label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light group-focus-within:text-quyl-purple transition-colors" />
                                    {role === 'student' ? (
                                        <input
                                            type="text"
                                            placeholder="Enter roll number"
                                            value={rollNumber}
                                            onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                                            required
                                            className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium"
                                        />
                                    ) : (
                                        <input
                                            type="email"
                                            placeholder="john@university.edu"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium"
                                        />
                                    )}
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-quyl-text ml-1">Temporary Password</label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light group-focus-within:text-quyl-purple transition-colors" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 pl-12 pr-12 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((value) => !value)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-quyl-text-light hover:text-quyl-purple transition-colors"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-quyl-text ml-1">System Role</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setRole('student')}
                                        className={`flex items-center justify-center space-x-2 p-3 rounded-xl border-2 transition-all font-bold text-sm ${
                                            role === 'student'
                                            ? 'bg-quyl-purple-light border-quyl-purple text-quyl-purple'
                                            : 'bg-white border-quyl-border text-quyl-text-light hover:border-quyl-purple/30'
                                        }`}
                                    >
                                        <GraduationCap className="h-4 w-4" />
                                        <span>Student</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRole('teacher')}
                                        className={`flex items-center justify-center space-x-2 p-3 rounded-xl border-2 transition-all font-bold text-sm ${
                                            role === 'teacher'
                                            ? 'bg-quyl-purple-light border-quyl-purple text-quyl-purple'
                                            : 'bg-white border-quyl-border text-quyl-text-light hover:border-quyl-purple/30'
                                        }`}
                                    >
                                        <Briefcase className="h-4 w-4" />
                                        <span>Teacher</span>
                                    </button>
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-quyl-purple hover:bg-[#7C3AED] text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-quyl-purple/20 flex justify-center items-center space-x-2 mt-4 transform active:scale-[0.98]"
                            >
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>
                                    <UserPlus className="h-5 w-5" />
                                    <span>Register New Account</span>
                                </>}
                            </button>
                        </form>
                    </div>

                    {/* Class Management Section */}
                    <div className="bg-white rounded-quyl shadow-sm border border-quyl-border overflow-hidden">
                        <div className="px-8 py-6 border-b border-quyl-border flex items-center space-x-3 bg-slate-50/50">
                            <PlusCircle className="text-[#059669] h-6 w-6" />
                            <h3 className="text-xl font-bold text-quyl-text">Course Enrollment</h3>
                        </div>
                        <form onSubmit={handleCreateClass} className="p-8 space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-quyl-text ml-1">Class Title</label>
                                <div className="relative group">
                                    <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light group-focus-within:text-quyl-purple transition-colors" />
                                    <input
                                        type="text"
                                        placeholder="e.g. Web Design: From Figma to Web"
                                        value={className}
                                        onChange={(e) => setClassName(e.target.value)}
                                        required
                                        className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-quyl-text ml-1">Assigned Instructor</label>
                                <div className="relative group">
                                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light group-focus-within:text-quyl-purple transition-colors z-10" />
                                    <select
                                        value={teacherId}
                                        onChange={(e) => setTeacherId(e.target.value)}
                                        required
                                        className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium appearance-none"
                                    >
                                        <option value="">Select a Teacher</option>
                                        {teachers.map(teacher => (
                                            <option key={teacher._id} value={teacher._id}>
                                                {teacher.name} ({teacher.email})
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-quyl-text-light pointer-events-none" />
                                </div>
                            </div>

                            <div className="p-6 bg-[#F0FDF4] rounded-2xl border border-[#DCFCE7] mt-4">
                                <p className="text-xs text-[#166534] font-semibold leading-relaxed">
                                    <span className="font-bold uppercase tracking-wider block mb-1">Pro Tip:</span>
                                    If the teacher isn't listed, register their account first in the Account Management section above.
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-[#10B981] hover:bg-[#059669] text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-600/20 mt-4 flex justify-center items-center space-x-2 transform active:scale-[0.98]"
                            >
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>
                                    <PlusCircle className="h-5 w-5" />
                                    <span>Create New Course</span>
                                </>}
                            </button>
                        </form>
                    </div>
                </div>

                {/* My Courses List (Quyl Style Table) */}
                <section className="bg-white rounded-quyl shadow-sm border border-quyl-border overflow-hidden">
                    <div className="px-8 py-6 border-b border-quyl-border flex items-center justify-between bg-slate-50/50">
                        <h3 className="text-xl font-bold text-quyl-text">System Courses</h3>
                        <div className="flex bg-quyl-bg p-1 rounded-xl border border-quyl-border">
                            <button className="px-4 py-1.5 text-xs font-bold bg-white text-quyl-purple shadow-sm rounded-lg border border-quyl-border transition-all">Active</button>
                            <button className="px-4 py-1.5 text-xs font-bold text-quyl-text-light hover:text-quyl-text transition-all">Completed</button>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-quyl-bg/50 border-b border-quyl-border">
                                <tr>
                                    <th className="px-8 py-4 text-[10px] font-bold text-quyl-text-light uppercase tracking-widest">Course Name</th>
                                    <th className="px-8 py-4 text-[10px] font-bold text-quyl-text-light uppercase tracking-widest">Instructor</th>
                                    <th className="px-8 py-4 text-[10px] font-bold text-quyl-text-light uppercase tracking-widest">Progress</th>
                                    <th className="px-8 py-4 text-[10px] font-bold text-quyl-text-light uppercase tracking-widest text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-quyl-border">
                                {classes.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="px-8 py-12 text-center text-quyl-text-light font-medium italic">No courses created in the system yet.</td>
                                    </tr>
                                ) : (
                                    classes.map((c, index) => (
                                        <tr key={c._id} className="hover:bg-quyl-purple-light/30 transition-colors">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center space-x-4">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm ${
                                                        ['bg-[#F43F5E]', 'bg-[#F59E0B]', 'bg-[#10B981]', 'bg-[#6366F1]'][index % 4]
                                                    }`}>
                                                        {c.name.charAt(0)}
                                                    </div>
                                                    <span className="text-sm font-bold text-quyl-text">{c.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-sm font-semibold text-quyl-text-light">{c.teacher?.name || 'Unassigned'}</td>
                                            <td className="px-8 py-5">
                                                <div className="w-full bg-quyl-bg rounded-full h-1.5 overflow-hidden">
                                                    <div className={`h-full rounded-full ${
                                                        ['bg-[#F43F5E]', 'bg-[#F59E0B]', 'bg-[#10B981]', 'bg-[#6366F1]'][index % 4]
                                                    }`} style={{ width: '45%' }}></div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase tracking-wider">Active</span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </Layout>
    );
};

export default AdminDashboard;
