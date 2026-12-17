import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Construction,
  Trash2,
  Lightbulb,
  Droplets,
  AlertTriangle,
  MapPin,
  Camera,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  UploadCloud,
  X,
  LocateFixed,
  FileText,
  Sparkles,
} from 'lucide-react';
import { createIssue } from '../api/issueApi';
import LocationPickerMap from './LocationPickerMap';
import Button from './ui/Button';
import Card from './ui/Card';
import Badge from './ui/Badge';

const STEPS = [
  { id: 1, title: 'Details', icon: FileText },
  { id: 2, title: 'Location', icon: MapPin },
  { id: 3, title: 'Photo', icon: Camera },
  { id: 4, title: 'Review', icon: CheckCircle2 },
];

const CATEGORIES = [
  { id: 'Pothole', label: 'Roads & Potholes', icon: Construction },
  { id: 'Garbage', label: 'Garbage & Waste', icon: Trash2 },
  { id: 'Streetlight', label: 'Streetlights', icon: Lightbulb },
  { id: 'Water', label: 'Water Leakage', icon: Droplets },
  { id: 'Other', label: 'Other Hazard', icon: AlertTriangle },
];

const PRIORITIES = [
  { id: 'Low', label: 'Low', desc: 'Minor inconvenience', color: 'border-slate-300 dark:border-slate-700' },
  { id: 'Medium', label: 'Medium', desc: 'Needs attention', color: 'border-sky-300 dark:border-sky-700' },
  { id: 'High', label: 'High', desc: 'Safety or traffic risk', color: 'border-amber-400 dark:border-amber-600' },
  { id: 'Critical', label: 'Critical', desc: 'Urgent hazard', color: 'border-rose-500 dark:border-rose-600' },
];

function IssueForm({ onIssueCreated, onCancel }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Pothole',
    priority: 'Medium',
    address: '',
    latitude: '',
    longitude: '',
  });
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
  };

  const processFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Photo is too large. Maximum size is 5MB.');
      return;
    }
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleMapLocationSelect = ({ address, latitude, longitude }) => {
    setFormData((prev) => ({
      ...prev,
      address: address || prev.address,
      latitude: latitude ? String(latitude) : '',
      longitude: longitude ? String(longitude) : '',
    }));
    if (error) setError(null);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let resolvedAddress = `Current GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              resolvedAddress = data.display_name.split(',').slice(0, 3).join(', ');
            }
          }
        } catch {
          // keep coordinate fallback
        }
        setFormData((prev) => ({
          ...prev,
          latitude: String(latitude),
          longitude: String(longitude),
          address: resolvedAddress,
        }));
        setLocatingGps(false);
        toast.success('Current location detected!');
      },
      () => {
        setLocatingGps(false);
        toast.error('Could not access GPS. Please click on the map to set location.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const validateStep = (targetStep) => {
    if (targetStep > 1 && step === 1) {
      if (!formData.title.trim() || formData.title.trim().length < 5) {
        setError('Please enter a clear title (at least 5 characters).');
        return false;
      }
      if (!formData.description.trim() || formData.description.trim().length < 10) {
        setError('Please describe the issue in at least 10 characters.');
        return false;
      }
    }
    if (targetStep > 2 && step === 2) {
      if (!formData.address.trim()) {
        setError('Please pin a location on the map or enter a street/landmark address.');
        return false;
      }
    }
    setError(null);
    return true;
  };

  const goToStep = (next) => {
    if (next < step || validateStep(next)) {
      setStep(next);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = new FormData();
      data.append('title', formData.title.trim());
      data.append('description', formData.description.trim());
      data.append('category', formData.category);
      data.append('priority', formData.priority);
      data.append('address', formData.address.trim());
      if (formData.latitude) data.append('latitude', formData.latitude);
      if (formData.longitude) data.append('longitude', formData.longitude);
      if (photo) data.append('photo', photo);

      await createIssue(data);
      setSubmitted(true);
      toast.success('Issue reported successfully!');

      setTimeout(() => {
        if (onIssueCreated) onIssueCreated();
      }, 1400);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit issue. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <Card className="p-10 text-center max-w-xl mx-auto my-8">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 16 }}
          className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-5"
        >
          <CheckCircle2 className="w-10 h-10" />
        </motion.div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Report Submitted!
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Your report has been logged and is now visible on the community feed and ward map.
        </p>
      </Card>
    );
  }

  const progressPercent = (step / STEPS.length) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="primary" className="mb-2">
            <Sparkles className="w-3.5 h-3.5" /> New Civic Report
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Report a Local Issue
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Step {step} of {STEPS.length}: {STEPS[step - 1].title}
          </p>
        </div>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      {/* Progress Bar & Step Indicators */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => goToStep(s.id)}
                className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-sm'
                    : isDone
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{s.title}</span>
              </button>
            );
          })}
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-teal-500 to-sky-500 rounded-full"
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </Card>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Multi-step Form Card */}
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit}>
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Category Chips */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2.5">
                    Category *
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {CATEGORIES.map((cat) => {
                      const Icon = cat.icon;
                      const selected = formData.category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, category: cat.id }))}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                            selected
                              ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Priority Selector */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2.5">
                    Urgency / Priority
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PRIORITIES.map((p) => {
                      const selected = formData.priority === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, priority: p.id }))}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 ring-1 ring-teal-600'
                              : `bg-slate-50 dark:bg-slate-800/70 ${p.color}`
                          }`}
                        >
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {p.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {p.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label
                    htmlFor="issue-title"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Issue Title *
                  </label>
                  <input
                    id="issue-title"
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="e.g. Deep pothole near Main Market bus stop"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label
                    htmlFor="issue-desc"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Detailed Description *
                  </label>
                  <textarea
                    id="issue-desc"
                    name="description"
                    rows="4"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Describe the exact problem, how long it has been there, and any safety impact..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Pin Exact Location
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Click on the map or use your device GPS to auto-detect address.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={locatingGps}
                    onClick={handleUseCurrentLocation}
                  >
                    <LocateFixed className="w-4 h-4" />
                    Use my current location
                  </Button>
                </div>

                <LocationPickerMap
                  initialLat={formData.latitude}
                  initialLng={formData.longitude}
                  initialAddress={formData.address}
                  onLocationSelect={handleMapLocationSelect}
                  height="300px"
                />

                <div>
                  <label
                    htmlFor="issue-address"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Landmark / Street Address *
                  </label>
                  <input
                    id="issue-address"
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="e.g. Ward 4, Karve Road, opposite City Hospital"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Upload Photo Evidence (Optional)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Clear photos help municipal crews assess and resolve issues faster.
                  </p>
                </div>

                {!photoPreview ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-2xl p-10 text-center transition-colors ${
                      isDragging
                        ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40'
                    }`}
                  >
                    <input
                      type="file"
                      id="issue-photo-input"
                      accept="image/*"
                      onChange={(e) => processFile(e.target.files?.[0])}
                      className="hidden"
                    />
                    <label
                      htmlFor="issue-photo-input"
                      className="flex flex-col items-center cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-3">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        Click to upload or drag & drop
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        PNG, JPG, WEBP up to 5MB
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    <img
                      src={photoPreview}
                      alt="Issue preview"
                      className="w-full max-h-72 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setPhotoPreview(null);
                      }}
                      className="absolute top-3 right-3 p-2 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <div className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                      <span className="truncate font-medium">{photo?.name}</span>
                      <span>{((photo?.size || 0) / (1024 * 1024)).toFixed(2)} MB</span>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Review Your Report
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Confirm the details below before submitting to municipal authorities.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-5 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{formData.category}</Badge>
                    <Badge
                      variant={
                        formData.priority === 'Critical'
                          ? 'danger'
                          : formData.priority === 'High'
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {formData.priority} Priority
                    </Badge>
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                      {formData.title}
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {formData.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <MapPin className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>{formData.address}</span>
                  </div>

                  {photoPreview && (
                    <img
                      src={photoPreview}
                      alt="Review preview"
                      className="w-full h-44 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                    />
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Footer */}
          <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            {step > 1 ? (
              <Button type="button" variant="outline" onClick={() => goToStep(step - 1)}>
                <ArrowLeft className="w-4 h-4" /> Back
              </Button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <Button type="button" variant="primary" onClick={() => goToStep(step + 1)}>
                Next Step <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button type="submit" variant="primary" loading={loading}>
                Submit Report <CheckCircle2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}

export default IssueForm;
