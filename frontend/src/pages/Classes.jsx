import { useState, useEffect } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import {
    BookOpen,
    Users,
    Calendar,
    Search,
    Filter,
    MoreVertical,
    ChevronRight,
    Loader2,
    AlertCircle
} from 'lucide-react';

const Classes = () => {
    const [classes, setClasses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        setIsLoading(true);
        try {
            const res = await api.get('/classes');
            setClasses(res.data.data);
            setError('');
        } catch (err) {
            setError('Failed to load classes. Please try again later.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const filteredClasses = classes.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.teacher?.name && c.teacher.name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <Layout title="Your Classes">
            <div className="space-y-6 animate-in fade-in duration-500">
                {/* Search and Filters */}
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light" />
                        <input
                            type="text"
                            placeholder="Search classes or teachers..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-quyl-border focus:ring-2 focus:ring-quyl-purple/20 focus:border-quyl-purple outline-none transition-all"
                        />
                    </div>
                    <div className="flex items-center space-x-3 w-full md:w-auto">
                        <button className="flex-1 md:flex-none flex items-center justify-center space-x-2 px-4 py-3 bg-white border border-quyl-border rounded-2xl text-quyl-text hover:bg-quyl-purple-light hover:text-quyl-purple transition-colors">
                            <Filter className="h-5 w-5" />
                            <span className="font-semibold text-sm">Filter</span>
                        </button>
                    </div>
                </div>

                {/* Error State */}
                {error && (
                    <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-center space-x-3">
                        <AlertCircle className="text-red-500 h-5 w-5" />
                        <p className="text-red-700 font-semibold text-sm">{error}</p>
                    </div>
                )}

                {/* Loading State */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 space-y-4">
                        <Loader2 className="h-10 w-10 animate-spin text-quyl-purple" />
                        <p className="text-quyl-text-light font-medium">Fetching classes...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {filteredClasses.length > 0 ? (
                            filteredClasses.map((c) => (
                                <div key={c._id} className="group bg-white rounded-[2rem] p-6 border border-quyl-border hover:border-quyl-purple/30 hover:shadow-xl hover:shadow-quyl-purple/5 transition-all duration-300 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-quyl-purple/5 rounded-full -mr-12 -mt-12 group-hover:bg-quyl-purple/10 transition-colors"></div>

                                    <div className="flex items-start justify-between mb-6">
                                        <div className="w-12 h-12 bg-quyl-purple-light rounded-2xl flex items-center justify-center">
                                            <BookOpen className="h-6 w-6 text-quyl-purple" />
                                        </div>
                                        <button className="text-quyl-text-light hover:text-quyl-text p-1">
                                            <MoreVertical className="h-5 w-5" />
                                        </button>
                                    </div>

                                    <div className="space-y-1 mb-6">
                                        <h3 className="text-xl font-bold text-quyl-text group-hover:text-quyl-purple transition-colors line-clamp-1">
                                            {c.name}
                                        </h3>
                                        <div className="flex items-center text-quyl-text-light text-sm font-medium">
                                            <Users className="h-4 w-4 mr-2" />
                                            <span>{c.teacher?.name || 'Unassigned Teacher'}</span>
                                        </div>
                                    </div>

                                    <div className="pt-6 border-t border-quyl-border flex items-center justify-between">
                                        <div className="flex items-center text-quyl-text-light text-xs font-semibold uppercase tracking-wider">
                                            <Calendar className="h-4 w-4 mr-2" />
                                            Active
                                        </div>
                                        <button className="flex items-center space-x-1 text-quyl-purple font-bold text-sm group/btn">
                                            <span>View Details</span>
                                            <ChevronRight className="h-4 w-4 group-hover/btn:translate-x-1 transition-transform" />
                                        </button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full bg-white rounded-[2.5rem] p-12 border-2 border-dashed border-quyl-border flex flex-col items-center text-center space-y-4">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center">
                                    <BookOpen className="h-8 w-8 text-slate-300" />
                                </div>
                                <div>
                                    <h4 className="text-lg font-bold text-quyl-text">No classes found</h4>
                                    <p className="text-quyl-text-light max-w-xs">Try adjusting your search or contact your administrator.</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default Classes;
