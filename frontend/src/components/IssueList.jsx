import { useState, useMemo, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  MapPin,
  Clock,
  ThumbsUp,
  Trash2,
  Map as MapIcon,
  LayoutGrid,
  Plus,
  RefreshCw,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  Construction,
  Trash,
  Lightbulb,
  Droplets,
  AlertTriangle,
  Share2,
  ExternalLink,
  RotateCcw,
  Building2,
  User,
} from 'lucide-react';
import {
  toggleSupport,
  deleteIssue,
  updateIssueStatus,
  updateIssueDepartment,
} from '../api/issueApi';
import IssuesMapView from './IssuesMapView';
import Button from './ui/Button';
import Card from './ui/Card';
import Badge from './ui/Badge';
import Modal from './ui/Modal';
import { SkeletonCard } from './ui/Skeleton';
import EmptyState from './ui/EmptyState';

function formatTimeAgo(dateString) {
  if (!dateString) return 'Recently';
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return new Date(dateString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const CATEGORY_META = {
  Pothole: { label: 'Roads & Potholes', icon: Construction },
  Garbage: { label: 'Garbage & Waste', icon: Trash },
  Streetlight: { label: 'Streetlights', icon: Lightbulb },
  Water: { label: 'Water Leakage', icon: Droplets },
  Other: { label: 'Other Hazard', icon: AlertTriangle },
};

const STATUS_BADGE = {
  Pending: 'warning',
  'In Progress': 'secondary',
  Resolved: 'success',
};

function IssueList({
  issues = [],
  loading = false,
  onIssueUpdated,
  currentUser,
  onNavigateReport,
  onNavigateAnalytics,
}) {
  const isAdmin = currentUser?.role === 'admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [viewScope, setViewScope] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('cards');
  const [updatingId, setUpdatingId] = useState(null);
  const [detailIssue, setDetailIssue] = useState(null);

  useEffect(() => {
    setSearchTerm('');
    setCategoryFilter('All');
    setStatusFilter('All');
    setDeptFilter('All');
    setViewScope('all');
    setSortBy('newest');
    setViewMode('cards');
    setDetailIssue(null);
  }, [currentUser?.id]);

  // Keep detail modal synced if issues refresh
  useEffect(() => {
    if (detailIssue) {
      const updated = issues.find((i) => i._id === detailIssue._id);
      if (updated) setDetailIssue(updated);
    }
  }, [issues, detailIssue]);

  const metrics = useMemo(() => {
    const total = issues.length;
    const pending = issues.filter((i) => i.status === 'Pending').length;
    const inProgress = issues.filter((i) => i.status === 'In Progress').length;
    const resolved = issues.filter((i) => i.status === 'Resolved').length;
    const myCount = issues.filter(
      (iss) =>
        currentUser &&
        iss.createdBy &&
        (iss.createdBy === currentUser.id || iss.createdBy?._id === currentUser.id)
    ).length;
    return { total, pending, inProgress, resolved, myCount };
  }, [issues, currentUser]);

  const handleToggleSupport = async (e, id) => {
    e?.stopPropagation();
    if (!currentUser) {
      toast.error('Please sign in to upvote issues.');
      return;
    }
    try {
      setUpdatingId(id);
      await toggleSupport(id);
      toast.success('Vote updated!');
      await onIssueUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating vote.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this report?')) return;
    try {
      await deleteIssue(id);
      toast.success('Report deleted.');
      if (detailIssue?._id === id) setDetailIssue(null);
      await onIssueUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error deleting issue.');
    }
  };

  const handleStatusChange = async (id, status) => {
    setUpdatingId(id);
    try {
      await updateIssueStatus(id, status);
      toast.success(`Status updated to "${status}"`);
      await onIssueUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDepartmentChange = async (id, department) => {
    setUpdatingId(id);
    try {
      await updateIssueDepartment(id, department);
      toast.success(`Assigned to "${department}"`);
      await onIssueUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign department.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleShare = async (e, issue) => {
    e?.stopPropagation();
    const shareUrl = `${window.location.origin}${window.location.pathname}#issue-${issue._id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Share link copied!');
    } catch {
      window.prompt('Copy this report link', shareUrl);
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('All');
    setStatusFilter('All');
    setDeptFilter('All');
    setViewScope('all');
    setSortBy('newest');
  };

  const isAnyFilterActive =
    Boolean(searchTerm) ||
    categoryFilter !== 'All' ||
    statusFilter !== 'All' ||
    deptFilter !== 'All' ||
    viewScope !== 'all';

  const filteredIssues = useMemo(() => {
    return issues
      .filter((issue) => {
        if (viewScope === 'my') {
          const isOwner =
            currentUser &&
            issue.createdBy &&
            (issue.createdBy === currentUser.id || issue.createdBy?._id === currentUser.id);
          if (!isOwner) return false;
        }
        if (isAdmin && viewScope === 'pending' && issue.status !== 'Pending') return false;
        if (isAdmin && viewScope === 'resolved' && issue.status !== 'Resolved') return false;

        const q = searchTerm.trim().toLowerCase();
        const matchSearch =
          !q ||
          issue.title?.toLowerCase().includes(q) ||
          issue.description?.toLowerCase().includes(q) ||
          issue.location?.address?.toLowerCase().includes(q) ||
          issue.createdBy?.name?.toLowerCase().includes(q);

        const matchCategory = categoryFilter === 'All' || issue.category === categoryFilter;
        const matchStatus = statusFilter === 'All' || issue.status === statusFilter;
        const matchDept = deptFilter === 'All' || issue.department === deptFilter;

        return matchSearch && matchCategory && matchStatus && matchDept;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
        if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
        if (sortBy === 'supported') return (b.supporters?.length || 0) - (a.supporters?.length || 0);
        return 0;
      });
  }, [issues, viewScope, searchTerm, categoryFilter, statusFilter, deptFilter, sortBy, currentUser, isAdmin]);

  return (
    <div className="space-y-6">
      {/* Header & Quick Metrics */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {isAdmin
                ? `Ward Resolution Console — ${currentUser?.name || 'Officer'}`
                : `Community Issue Feed`}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {isAdmin
                ? 'Triage incoming citizen reports, assign departments, and track resolution progress.'
                : 'Browse local reports, upvote problems you face too, and track live fixes.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin ? (
              <>
                {onNavigateAnalytics && (
                  <Button variant="secondary" size="sm" onClick={onNavigateAnalytics}>
                    <BarChart3 className="w-4 h-4" /> Ward Analytics
                  </Button>
                )}
                <Button variant="primary" size="sm" onClick={onIssueUpdated}>
                  <RefreshCw className="w-4 h-4" /> Refresh
                </Button>
              </>
            ) : (
              <Button variant="primary" size="md" onClick={onNavigateReport}>
                <Plus className="w-4 h-4" /> Report Issue
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
          {[
            { label: 'Total Reports', val: metrics.total, scope: 'all', status: 'All' },
            { label: 'Pending', val: metrics.pending, scope: 'all', status: 'Pending' },
            { label: 'In Progress', val: metrics.inProgress, scope: 'all', status: 'In Progress' },
            { label: 'Resolved', val: metrics.resolved, scope: 'all', status: 'Resolved' },
          ].map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => {
                setViewScope(m.scope);
                setStatusFilter(m.status);
              }}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                statusFilter === m.status && viewScope === m.scope
                  ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-500'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-teal-400'
              }`}
            >
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{m.val}</div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</div>
            </button>
          ))}
        </div>
      </Card>

      {/* Search & Filters */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Scope Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewScope('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                viewScope === 'all'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({issues.length})
            </button>
            <button
              type="button"
              onClick={() => setViewScope('my')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                viewScope === 'my'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              My Reports ({metrics.myCount})
            </button>
          </div>

          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, description, or street..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Sort & Selects */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="All">All Departments</option>
              <option value="Roads">Roads</option>
              <option value="Sanitation">Sanitation</option>
              <option value="Electricity">Electricity</option>
              <option value="Water Supply">Water Supply</option>
              <option value="Not Assigned">Unassigned</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="newest">Newest First</option>
              <option value="supported">Most Upvoted</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Category Pills + View Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Pothole', 'Garbage', 'Streetlight', 'Water', 'Other'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 text-teal-700 dark:text-teal-300'
                    : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                {cat === 'All' ? 'All Categories' : CATEGORY_META[cat]?.label || cat}
              </button>
            ))}
            {isAnyFilterActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-900 text-teal-600 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white dark:bg-slate-900 text-teal-600 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Map ({filteredIssues.filter((i) => i.location?.latitude).length})
            </button>
          </div>
        </div>
      </Card>

      {/* Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
      ) : viewMode === 'map' ? (
        <Card className="p-4">
          <IssuesMapView
            issues={filteredIssues}
            height="560px"
            onSelectIssue={(iss) => setDetailIssue(iss)}
          />
        </Card>
      ) : filteredIssues.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIssues.map((issue) => {
            const catMeta = CATEGORY_META[issue.category] || CATEGORY_META.Other;
            const CatIcon = catMeta.icon;
            const isSupported = currentUser && issue.supporters?.includes(currentUser.id);

            return (
              <Card
                key={issue._id}
                hover
                onClick={() => setDetailIssue(issue)}
                className={`overflow-hidden flex flex-col justify-between ${
                  updatingId === issue._id ? 'opacity-60' : ''
                }`}
              >
                <div>
                  {issue.photo ? (
                    <img
                      src={issue.photo}
                      alt={issue.title}
                      className="w-full h-44 object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-32 bg-gradient-to-br from-slate-100 to-teal-50/70 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-teal-600/50 dark:text-teal-400/40">
                      <CatIcon className="w-10 h-10" />
                    </div>
                  )}

                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={STATUS_BADGE[issue.status] || 'neutral'}>
                        {issue.status}
                      </Badge>
                      <Badge variant="neutral">
                        <CatIcon className="w-3 h-3" /> {issue.category}
                      </Badge>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1">
                      {issue.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {issue.description}
                    </p>

                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                      <span className="inline-flex items-center gap-1 truncate max-w-[65%]">
                        <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="truncate">{issue.location?.address || 'Local Ward'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        {formatTimeAgo(issue.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  {!isAdmin ? (
                    <button
                      type="button"
                      disabled={updatingId !== null}
                      onClick={(e) => handleToggleSupport(e, issue._id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        isSupported
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>I face this too</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-black/10 dark:bg-white/15 text-[11px]">
                        {issue.supporters?.length || 0}
                      </span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
                      <ThumbsUp className="w-3.5 h-3.5 text-teal-600" />
                      {issue.supporters?.length || 0} Citizen Votes
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={(e) => handleShare(e, issue)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Copy link"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={AlertCircle}
          title="No Matching Reports Found"
          description={
            isAnyFilterActive
              ? 'Try clearing your search or adjusting the category and status filters.'
              : 'No civic issues have been reported yet. Be the first to report one!'
          }
          actionLabel={isAnyFilterActive ? 'Reset Filters' : !isAdmin ? 'Report an Issue' : undefined}
          onAction={isAnyFilterActive ? resetFilters : onNavigateReport}
        />
      )}

      {/* Detail Modal with Status Timeline */}
      <Modal
        isOpen={Boolean(detailIssue)}
        onClose={() => setDetailIssue(null)}
        title={detailIssue?.title}
        subtitle={detailIssue ? `Reported ${formatTimeAgo(detailIssue.createdAt)}` : ''}
      >
        {detailIssue && (
          <div className="space-y-6">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={STATUS_BADGE[detailIssue.status] || 'neutral'}>
                {detailIssue.status}
              </Badge>
              <Badge variant="primary">{detailIssue.category}</Badge>
              {detailIssue.priority && (
                <Badge variant={detailIssue.priority === 'Critical' ? 'danger' : 'neutral'}>
                  {detailIssue.priority} Priority
                </Badge>
              )}
            </div>

            {/* 3-Stage Status Timeline */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Resolution Timeline
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Reported', active: true },
                  {
                    label: 'In Progress',
                    active: detailIssue.status === 'In Progress' || detailIssue.status === 'Resolved',
                  },
                  { label: 'Resolved', active: detailIssue.status === 'Resolved' },
                ].map((stage, idx) => (
                  <div key={stage.label} className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        stage.active
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                      }`}
                    >
                      {stage.active ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        stage.active ? 'text-slate-900 dark:text-white' : 'text-slate-400'
                      }`}
                    >
                      {stage.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {detailIssue.photo && (
              <img
                src={detailIssue.photo}
                alt={detailIssue.title}
                className="w-full max-h-72 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
              />
            )}

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {detailIssue.description}
            </p>

            {/* Meta Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <MapPin className="w-4 h-4 text-teal-600 shrink-0" />
                <span>{detailIssue.location?.address || 'Local Ward'}</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <Building2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Unit: {detailIssue.department || 'Not Assigned'}</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <User className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Reporter: {detailIssue.createdBy?.name || 'Resident'}</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <ThumbsUp className="w-4 h-4 text-teal-600 shrink-0" />
                <span>{detailIssue.supporters?.length || 0} citizens face this too</span>
              </div>
            </div>

            {/* Map Preview */}
            {detailIssue.location?.latitude && detailIssue.location?.longitude && (
              <div className="space-y-2">
                <IssuesMapView selectedIssue={detailIssue} height="220px" />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${detailIssue.location.latitude},${detailIssue.location.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open in Google Maps
                </a>
              </div>
            )}

            {/* Admin Controls */}
            {isAdmin && (
              <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Update Status
                  </label>
                  <select
                    disabled={updatingId !== null}
                    value={detailIssue.status}
                    onChange={(e) => handleStatusChange(detailIssue._id, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Assign Department
                  </label>
                  <select
                    disabled={updatingId !== null}
                    value={detailIssue.department || 'Not Assigned'}
                    onChange={(e) => handleDepartmentChange(detailIssue._id, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    <option value="Not Assigned">Not Assigned</option>
                    <option value="Roads">Roads</option>
                    <option value="Sanitation">Sanitation</option>
                    <option value="Electricity">Electricity</option>
                    <option value="Water Supply">Water Supply</option>
                  </select>
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
              {!isAdmin ? (
                <Button
                  variant={
                    currentUser && detailIssue.supporters?.includes(currentUser.id)
                      ? 'primary'
                      : 'outline'
                  }
                  size="sm"
                  disabled={updatingId !== null}
                      onClick={(e) => handleToggleSupport(e, detailIssue._id)}
                >
                  <ThumbsUp className="w-4 h-4" />
                  I face this too ({detailIssue.supporters?.length || 0})
                </Button>
              ) : (
                <div />
              )}

              {(isAdmin ||
                (currentUser &&
                  (detailIssue.createdBy === currentUser.id ||
                    detailIssue.createdBy?._id === currentUser.id))) && (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={updatingId !== null}
                  onClick={() => handleDelete(detailIssue._id)}
                >
                  <Trash2 className="w-4 h-4" /> Delete Report
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default IssueList;
