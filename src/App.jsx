import { useState, useMemo, useCallback } from "react";
import {
  Calendar, Users, Clock, AlertTriangle, BarChart3, ArrowLeftRight,
  Plus, X, ChevronLeft, ChevronRight, Download, Zap, Building2,
  User, Shield, Heart, Brain, Bone, Eye, Check, Info, Trash2, Filter
} from "lucide-react";

// ─── Constants ───────────────────────────────────────────────────────────────

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ROLES = ["Nurse", "Doctor", "Technician", "Admin"];
const DEPARTMENTS = ["ER", "ICU", "Surgery", "Pediatrics", "Radiology"];
const SHIFTS = [
  { id: "morning", label: "Morning", time: "7am–3pm", hours: 8, start: 7, end: 15, color: "amber" },
  { id: "afternoon", label: "Afternoon", time: "3pm–11pm", hours: 8, start: 15, end: 23, color: "sky" },
  { id: "night", label: "Night", time: "11pm–7am", hours: 8, start: 23, end: 7, color: "indigo" },
];

const DEPT_COLORS = {
  ER: { bg: "bg-red-100", text: "text-red-800", border: "border-red-300", badge: "bg-red-500", light: "bg-red-50" },
  ICU: { bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-300", badge: "bg-blue-500", light: "bg-blue-50" },
  Surgery: { bg: "bg-emerald-100", text: "text-emerald-800", border: "border-emerald-300", badge: "bg-emerald-500", light: "bg-emerald-50" },
  Pediatrics: { bg: "bg-purple-100", text: "text-purple-800", border: "border-purple-300", badge: "bg-purple-500", light: "bg-purple-50" },
  Radiology: { bg: "bg-orange-100", text: "text-orange-800", border: "border-orange-300", badge: "bg-orange-500", light: "bg-orange-50" },
};

const DEPT_ICONS = { ER: Heart, ICU: Brain, Surgery: Bone, Pediatrics: Shield, Radiology: Eye };

// ─── Sample Data ─────────────────────────────────────────────────────────────

const DEFAULT_MIN_STAFFING = {
  ER: { Nurse: 3, Doctor: 1, Technician: 1, Admin: 0 },
  ICU: { Nurse: 2, Doctor: 1, Technician: 1, Admin: 0 },
  Surgery: { Nurse: 2, Doctor: 1, Technician: 1, Admin: 0 },
  Pediatrics: { Nurse: 2, Doctor: 1, Technician: 0, Admin: 0 },
  Radiology: { Nurse: 1, Doctor: 1, Technician: 2, Admin: 0 },
};

let _id = 1;
const mkStaff = (name, role, dept, maxHrs, avail) => ({
  id: _id++, name, role, department: dept, maxHoursPerWeek: maxHrs,
  availability: avail,
});

const allDaysAllShifts = () => {
  const a = {};
  DAYS.forEach(d => { a[d] = ["morning", "afternoon", "night"]; });
  return a;
};
const weekdaysOnly = () => {
  const a = {};
  ["Monday","Tuesday","Wednesday","Thursday","Friday"].forEach(d => { a[d] = ["morning", "afternoon"]; });
  return a;
};
const noNights = () => {
  const a = {};
  DAYS.forEach(d => { a[d] = ["morning", "afternoon"]; });
  return a;
};
const nightsOnly = () => {
  const a = {};
  DAYS.forEach(d => { a[d] = ["night"]; });
  return a;
};
const partialWeek = (days, shifts) => {
  const a = {};
  days.forEach(d => { a[d] = shifts; });
  return a;
};

const INITIAL_STAFF = [
  mkStaff("Sarah Chen", "Nurse", "ER", 40, allDaysAllShifts()),
  mkStaff("James Wilson", "Doctor", "ER", 48, noNights()),
  mkStaff("Maria Garcia", "Nurse", "ER", 36, weekdaysOnly()),
  mkStaff("David Kim", "Technician", "ER", 40, allDaysAllShifts()),
  mkStaff("Emily Brown", "Nurse", "ICU", 40, allDaysAllShifts()),
  mkStaff("Robert Taylor", "Doctor", "ICU", 44, noNights()),
  mkStaff("Lisa Anderson", "Nurse", "ICU", 32, partialWeek(["Monday","Tuesday","Wednesday","Thursday"], ["morning","afternoon"])),
  mkStaff("Michael Lee", "Technician", "ICU", 40, nightsOnly()),
  mkStaff("Jennifer Martinez", "Nurse", "Surgery", 40, weekdaysOnly()),
  mkStaff("William Johnson", "Doctor", "Surgery", 48, allDaysAllShifts()),
  mkStaff("Jessica Davis", "Nurse", "Surgery", 36, noNights()),
  mkStaff("Daniel Thompson", "Technician", "Surgery", 40, allDaysAllShifts()),
  mkStaff("Amanda White", "Nurse", "Pediatrics", 40, noNights()),
  mkStaff("Christopher Harris", "Doctor", "Pediatrics", 44, weekdaysOnly()),
  mkStaff("Rachel Clark", "Nurse", "Pediatrics", 32, partialWeek(["Monday","Wednesday","Friday","Saturday","Sunday"], ["morning","afternoon","night"])),
  mkStaff("Kevin Robinson", "Nurse", "Radiology", 40, allDaysAllShifts()),
  mkStaff("Stephanie Lewis", "Doctor", "Radiology", 44, noNights()),
  mkStaff("Brian Walker", "Technician", "Radiology", 40, allDaysAllShifts()),
  mkStaff("Nicole Hall", "Technician", "Radiology", 36, weekdaysOnly()),
  mkStaff("Andrew Young", "Admin", "ER", 40, weekdaysOnly()),
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const shiftMeta = (id) => SHIFTS.find(s => s.id === id);

// ─── Auto-Scheduler ──────────────────────────────────────────────────────────

function autoSchedule(staff, minStaffing) {
  const schedule = {};
  const hoursUsed = {};
  staff.forEach(s => { hoursUsed[s.id] = 0; });

  DAYS.forEach(day => {
    schedule[day] = {};
    SHIFTS.forEach(shift => {
      schedule[day][shift.id] = [];
    });
  });

  // For each day and shift, try to meet minimum staffing per department and role
  DAYS.forEach(day => {
    SHIFTS.forEach(shift => {
      DEPARTMENTS.forEach(dept => {
        const reqs = minStaffing[dept] || {};
        ROLES.forEach(role => {
          const needed = reqs[role] || 0;
          if (needed === 0) return;
          // Find eligible staff
          const eligible = staff.filter(s =>
            s.department === dept &&
            s.role === role &&
            s.availability[day]?.includes(shift.id) &&
            hoursUsed[s.id] + shift.hours <= s.maxHoursPerWeek &&
            !schedule[day][shift.id].some(a => a.staffId === s.id)
          );
          // Sort by fewest hours used (spread work evenly)
          eligible.sort((a, b) => hoursUsed[a.id] - hoursUsed[b.id]);
          const toAssign = eligible.slice(0, needed);
          toAssign.forEach(s => {
            schedule[day][shift.id].push({ staffId: s.id, department: dept });
            hoursUsed[s.id] += shift.hours;
          });
        });
      });

      // Second pass: fill additional coverage — assign remaining available staff
      // who haven't been assigned this shift yet and still have hours budget
      const assigned = new Set(schedule[day][shift.id].map(a => a.staffId));
      const remaining = staff.filter(s =>
        !assigned.has(s.id) &&
        s.availability[day]?.includes(shift.id) &&
        hoursUsed[s.id] + shift.hours <= s.maxHoursPerWeek
      );
      remaining.sort((a, b) => hoursUsed[a.id] - hoursUsed[b.id]);
      // Add up to 1 extra per department/role combo beyond minimum
      const extraCounts = {};
      remaining.forEach(s => {
        const key = `${s.department}-${s.role}`;
        if (!extraCounts[key]) extraCounts[key] = 0;
        const minReq = (minStaffing[s.department]?.[s.role]) || 0;
        const currentCount = schedule[day][shift.id].filter(a => {
          const st = staff.find(x => x.id === a.staffId);
          return st && st.department === s.department && st.role === s.role;
        }).length;
        if (currentCount < minReq + 1 && extraCounts[key] < 1) {
          schedule[day][shift.id].push({ staffId: s.id, department: s.department });
          hoursUsed[s.id] += shift.hours;
          extraCounts[key]++;
        }
      });
    });
  });

  return schedule;
}

// ─── Conflict Detection ─────────────────────────────────────────────────────

function detectConflicts(schedule, staff, minStaffing) {
  const conflicts = [];
  const hoursMap = {};
  staff.forEach(s => { hoursMap[s.id] = 0; });

  // Calculate hours per staff
  DAYS.forEach(day => {
    SHIFTS.forEach(shift => {
      const assignments = schedule[day]?.[shift.id] || [];
      assignments.forEach(a => {
        hoursMap[a.staffId] = (hoursMap[a.staffId] || 0) + shift.hours;
      });
    });

    // Check double booking (back-to-back night then morning)
    const nightAssignees = (schedule[day]?.night || []).map(a => a.staffId);
    const nextDayIdx = DAYS.indexOf(day) + 1;
    if (nextDayIdx < 7) {
      const nextDay = DAYS[nextDayIdx];
      const morningAssignees = (schedule[nextDay]?.morning || []).map(a => a.staffId);
      nightAssignees.forEach(id => {
        if (morningAssignees.includes(id)) {
          const s = staff.find(x => x.id === id);
          conflicts.push({
            type: "double-booked",
            severity: "high",
            message: `${s?.name} has Night shift ${day} → Morning shift ${nextDay} (no rest)`,
            staffId: id,
          });
        }
      });
    }
  });

  // Check overtime
  staff.forEach(s => {
    const hrs = hoursMap[s.id] || 0;
    if (hrs > s.maxHoursPerWeek) {
      conflicts.push({
        type: "overtime",
        severity: "high",
        message: `${s.name} scheduled ${hrs}h (max ${s.maxHoursPerWeek}h)`,
        staffId: s.id,
      });
    } else if (hrs > s.maxHoursPerWeek * 0.9) {
      conflicts.push({
        type: "near-overtime",
        severity: "medium",
        message: `${s.name} at ${hrs}h / ${s.maxHoursPerWeek}h (${Math.round(hrs/s.maxHoursPerWeek*100)}%)`,
        staffId: s.id,
      });
    }
  });

  // Check understaffing
  DAYS.forEach(day => {
    SHIFTS.forEach(shift => {
      const assignments = schedule[day]?.[shift.id] || [];
      DEPARTMENTS.forEach(dept => {
        const reqs = minStaffing[dept] || {};
        ROLES.forEach(role => {
          const needed = reqs[role] || 0;
          if (needed === 0) return;
          const count = assignments.filter(a => {
            const s = staff.find(x => x.id === a.staffId);
            return s && s.department === dept && s.role === role;
          }).length;
          if (count < needed) {
            conflicts.push({
              type: "understaffed",
              severity: "high",
              message: `${dept} ${shift.label}: ${count}/${needed} ${role}${needed > 1 ? "s" : ""} on ${day}`,
            });
          }
        });
      });
    });
  });

  return conflicts;
}

// ─── Components ──────────────────────────────────────────────────────────────

function Badge({ children, color = "gray", className = "" }) {
  const colors = {
    gray: "bg-gray-100 text-gray-700",
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-700",
    green: "bg-green-100 text-green-700",
    blue: "bg-blue-100 text-blue-700",
    indigo: "bg-indigo-100 text-indigo-700",
    purple: "bg-purple-100 text-purple-700",
    sky: "bg-sky-100 text-sky-700",
    orange: "bg-orange-100 text-orange-700",
    emerald: "bg-emerald-100 text-emerald-700",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors[color] || colors.gray} ${className}`}>
      {children}
    </span>
  );
}

function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className={`bg-white rounded-2xl shadow-2xl ${wide ? "max-w-3xl" : "max-w-lg"} w-full mx-4 max-h-[90vh] overflow-auto`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"><X size={20} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Add Staff Modal ─────────────────────────────────────────────────────────

function AddStaffModal({ open, onClose, onAdd }) {
  const [form, setForm] = useState({ name: "", role: "Nurse", department: "ER", maxHoursPerWeek: 40 });
  const [avail, setAvail] = useState(() => allDaysAllShifts());

  const toggleAvail = (day, shiftId) => {
    setAvail(prev => {
      const next = { ...prev };
      const arr = next[day] ? [...next[day]] : [];
      if (arr.includes(shiftId)) {
        next[day] = arr.filter(s => s !== shiftId);
      } else {
        next[day] = [...arr, shiftId];
      }
      return next;
    });
  };

  const handleSubmit = () => {
    if (!form.name.trim()) return;
    onAdd({ ...form, maxHoursPerWeek: Number(form.maxHoursPerWeek), availability: avail });
    setForm({ name: "", role: "Nurse", department: "ER", maxHoursPerWeek: 40 });
    setAvail(allDaysAllShifts());
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Staff Member" wide>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Full name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Hours/Week</label>
            <input type="number" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" value={form.maxHoursPerWeek} onChange={e => setForm({...form, maxHoursPerWeek: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
              {ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" value={form.department} onChange={e => setForm({...form, department: e.target.value})}>
              {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Availability</label>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr>
                  <th className="text-left py-1 px-2 font-medium text-gray-500"></th>
                  {SHIFTS.map(s => <th key={s.id} className="py-1 px-2 font-medium text-gray-500 text-center">{s.label}<br /><span className="text-gray-400 font-normal">{s.time}</span></th>)}
                </tr>
              </thead>
              <tbody>
                {DAYS.map(day => (
                  <tr key={day}>
                    <td className="py-1 px-2 font-medium text-gray-700">{day}</td>
                    {SHIFTS.map(s => (
                      <td key={s.id} className="py-1 px-2 text-center">
                        <button
                          onClick={() => toggleAvail(day, s.id)}
                          className={`w-8 h-8 rounded-lg transition-all ${avail[day]?.includes(s.id) ? "bg-blue-500 text-white shadow-sm" : "bg-gray-100 text-gray-400 hover:bg-gray-200"}`}
                        >
                          {avail[day]?.includes(s.id) ? <Check size={14} className="mx-auto" /> : "–"}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
          <button onClick={handleSubmit} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">Add Staff Member</button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Staff Detail Modal ──────────────────────────────────────────────────────

function StaffDetailModal({ open, onClose, member, schedule, staff }) {
  if (!member) return null;
  const dc = DEPT_COLORS[member.department];
  let totalHrs = 0;
  const assignments = [];
  DAYS.forEach(day => {
    SHIFTS.forEach(shift => {
      const found = (schedule[day]?.[shift.id] || []).find(a => a.staffId === member.id);
      if (found) {
        totalHrs += shift.hours;
        assignments.push({ day, shift });
      }
    });
  });

  return (
    <Modal open={open} onClose={onClose} title={member.name} wide>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl ${dc.bg} flex items-center justify-center`}>
            <User size={22} className={dc.text} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Badge color={member.role === "Doctor" ? "blue" : member.role === "Nurse" ? "green" : member.role === "Technician" ? "purple" : "gray"}>{member.role}</Badge>
              <Badge color={dc.text.includes("red") ? "red" : dc.text.includes("blue") ? "blue" : dc.text.includes("emerald") ? "emerald" : dc.text.includes("purple") ? "purple" : "orange"}>{member.department}</Badge>
            </div>
            <p className="text-sm text-gray-500 mt-1">{totalHrs}h / {member.maxHoursPerWeek}h this week ({Math.round(totalHrs / member.maxHoursPerWeek * 100)}%)</p>
          </div>
        </div>
        <div className="bg-gray-50 rounded-xl p-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Weekly Schedule</h4>
          <div className="grid grid-cols-7 gap-1">
            {SHORT_DAYS.map(d => <div key={d} className="text-xs font-medium text-center text-gray-500 pb-1">{d}</div>)}
            {DAYS.map((day, i) => {
              const dayAssignments = assignments.filter(a => a.day === day);
              return (
                <div key={day} className="min-h-[64px] bg-white rounded-lg p-1 border border-gray-100">
                  {dayAssignments.length === 0 && <div className="text-xs text-gray-300 text-center mt-3">Off</div>}
                  {dayAssignments.map((a, j) => {
                    const sm = shiftMeta(a.shift.id);
                    const sc = sm.color;
                    return (
                      <div key={j} className={`text-xs px-1.5 py-1 rounded mb-0.5 bg-${sc}-100 text-${sc}-700`}>
                        {sm.label}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ─── Swap Request Modal ──────────────────────────────────────────────────────

function SwapModal({ open, onClose, staff, schedule, onSwap }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [day, setDay] = useState(DAYS[0]);
  const [shift, setShift] = useState(SHIFTS[0].id);

  const fromStaff = staff.find(s => s.id === Number(from));
  const eligible = useMemo(() => {
    if (!fromStaff) return [];
    return staff.filter(s =>
      s.id !== fromStaff.id &&
      s.department === fromStaff.department &&
      s.role === fromStaff.role &&
      s.availability[day]?.includes(shift)
    );
  }, [fromStaff, staff, day, shift]);

  const handleSwap = () => {
    if (!from || !to) return;
    onSwap(Number(from), Number(to), day, shift);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Request Shift Swap">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Staff Member</label>
          <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={from} onChange={e => { setFrom(e.target.value); setTo(""); }}>
            <option value="">Select staff…</option>
            {staff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role}, {s.department})</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={day} onChange={e => setDay(e.target.value)}>
              {DAYS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={shift} onChange={e => setShift(e.target.value)}>
              {SHIFTS.map(s => <option key={s.id} value={s.id}>{s.label} ({s.time})</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Swap With</label>
          {eligible.length === 0 && fromStaff && <p className="text-sm text-gray-400 italic">No eligible coworkers available for this shift.</p>}
          <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={to} onChange={e => setTo(e.target.value)} disabled={eligible.length === 0}>
            <option value="">Select coworker…</option>
            {eligible.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
          <button onClick={handleSwap} disabled={!from || !to} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 transition-colors font-medium">Submit Swap</button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────

export default function ShiftRx() {
  const [tab, setTab] = useState("schedule");
  const [staff, setStaff] = useState(INITIAL_STAFF);
  const [schedule, setSchedule] = useState({});
  const [minStaffing, setMinStaffing] = useState(DEFAULT_MIN_STAFFING);
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [showSwap, setShowSwap] = useState(false);
  const [swapHistory, setSwapHistory] = useState([]);
  const [deptFilter, setDeptFilter] = useState("All");
  const [generated, setGenerated] = useState(false);

  const conflicts = useMemo(() => detectConflicts(schedule, staff, minStaffing), [schedule, staff, minStaffing]);

  const hoursMap = useMemo(() => {
    const m = {};
    staff.forEach(s => { m[s.id] = 0; });
    DAYS.forEach(day => {
      SHIFTS.forEach(shift => {
        (schedule[day]?.[shift.id] || []).forEach(a => {
          m[a.staffId] = (m[a.staffId] || 0) + shift.hours;
        });
      });
    });
    return m;
  }, [schedule, staff]);

  const handleGenerate = useCallback(() => {
    const s = autoSchedule(staff, minStaffing);
    setSchedule(s);
    setGenerated(true);
  }, [staff, minStaffing]);

  const handleAddStaff = useCallback((data) => {
    setStaff(prev => [...prev, { ...data, id: Math.max(...prev.map(s => s.id)) + 1 }]);
  }, []);

  const handleRemoveStaff = useCallback((id) => {
    setStaff(prev => prev.filter(s => s.id !== id));
  }, []);

  const handleSwap = useCallback((fromId, toId, day, shiftId) => {
    setSchedule(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      const assignments = next[day]?.[shiftId] || [];
      const idx = assignments.findIndex(a => a.staffId === fromId);
      if (idx >= 0) {
        const dept = assignments[idx].department;
        assignments[idx] = { staffId: toId, department: dept };
      }
      return next;
    });
    const fromS = staff.find(s => s.id === fromId);
    const toS = staff.find(s => s.id === toId);
    setSwapHistory(prev => [...prev, { from: fromS?.name, to: toS?.name, day, shift: shiftId, time: new Date().toLocaleTimeString() }]);
  }, [staff]);

  const handleExport = () => {
    const data = { staff, schedule, minStaffing, conflicts, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "shiftrx-schedule.json"; a.click();
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: "schedule", label: "Schedule", icon: Calendar },
    { id: "staff", label: "Staff", icon: Users },
    { id: "conflicts", label: "Conflicts", icon: AlertTriangle, count: conflicts.filter(c => c.severity === "high").length },
    { id: "stats", label: "Stats", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Building2 },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
              <Clock size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 tracking-tight">ShiftRx</h1>
              <p className="text-xs text-gray-400 -mt-0.5">Clinical Staff Scheduling</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowSwap(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeftRight size={15} /> Swap
            </button>
            <button onClick={handleExport} className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <Download size={15} /> Export
            </button>
            <button onClick={handleGenerate} className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm">
              <Zap size={15} /> Auto-Schedule
            </button>
          </div>
        </div>
        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav className="flex gap-1 -mb-px">
            {tabs.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === t.id ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"}`}>
                <t.icon size={15} />
                {t.label}
                {t.count > 0 && <span className="ml-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{t.count}</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Schedule Tab */}
        {tab === "schedule" && (
          <div>
            {!generated ? (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Calendar size={28} className="text-blue-500" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">No Schedule Generated</h2>
                <p className="text-gray-500 mb-6 max-w-md mx-auto">Click Auto-Schedule to generate a weekly schedule based on staff availability and department requirements.</p>
                <button onClick={handleGenerate} className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium shadow-sm">
                  <Zap size={16} /> Generate Schedule
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Weekly Schedule</h2>
                  <div className="flex items-center gap-2">
                    <Filter size={14} className="text-gray-400" />
                    <select className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
                      <option value="All">All Departments</option>
                      {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-24">Shift</th>
                          {SHORT_DAYS.map(d => (
                            <th key={d} className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider px-2 py-3">{d}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {SHIFTS.map(shift => (
                          <tr key={shift.id} className="border-t border-gray-100">
                            <td className="px-4 py-3 align-top">
                              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-${shift.color}-50 text-${shift.color}-700`}>
                                <Clock size={12} />
                                <span className="text-xs font-semibold">{shift.label}</span>
                              </div>
                              <div className="text-xs text-gray-400 mt-0.5 ml-1">{shift.time}</div>
                            </td>
                            {DAYS.map(day => {
                              const assignments = (schedule[day]?.[shift.id] || [])
                                .filter(a => deptFilter === "All" || a.department === deptFilter);
                              return (
                                <td key={day} className="px-2 py-3 align-top">
                                  <div className="space-y-1 min-w-[110px]">
                                    {assignments.map((a, i) => {
                                      const s = staff.find(x => x.id === a.staffId);
                                      if (!s) return null;
                                      const dc = DEPT_COLORS[s.department];
                                      return (
                                        <button key={i} onClick={() => setSelectedStaff(s)}
                                          className={`w-full text-left px-2 py-1.5 rounded-lg ${dc.bg} ${dc.border} border text-xs transition-all hover:shadow-sm hover:scale-[1.02]`}>
                                          <div className={`font-medium ${dc.text} truncate`}>{s.name}</div>
                                          <div className="text-gray-500 text-[10px]">{s.role} · {s.department}</div>
                                        </button>
                                      );
                                    })}
                                    {assignments.length === 0 && (
                                      <div className="text-xs text-gray-300 text-center py-2">—</div>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                {/* Legend */}
                <div className="flex items-center gap-4 mt-4 flex-wrap">
                  {DEPARTMENTS.map(d => {
                    const dc = DEPT_COLORS[d];
                    const Icon = DEPT_ICONS[d];
                    return (
                      <div key={d} className="flex items-center gap-1.5">
                        <div className={`w-3 h-3 rounded ${dc.badge}`}></div>
                        <span className="text-xs text-gray-600">{d}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Staff Tab */}
        {tab === "staff" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Staff Directory ({staff.length})</h2>
              <button onClick={() => setShowAddStaff(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                <Plus size={15} /> Add Staff
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {staff.map(s => {
                const dc = DEPT_COLORS[s.department];
                const Icon = DEPT_ICONS[s.department];
                const hrs = hoursMap[s.id] || 0;
                const pct = Math.round(hrs / s.maxHoursPerWeek * 100);
                return (
                  <div key={s.id} className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer group"
                    onClick={() => setSelectedStaff(s)}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${dc.bg} flex items-center justify-center`}>
                          <Icon size={18} className={dc.text} />
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900 text-sm">{s.name}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Badge color={s.role === "Doctor" ? "blue" : s.role === "Nurse" ? "green" : s.role === "Technician" ? "purple" : "gray"}>{s.role}</Badge>
                            <Badge color={dc.text.includes("red") ? "red" : dc.text.includes("blue") ? "blue" : dc.text.includes("emerald") ? "emerald" : dc.text.includes("purple") ? "purple" : "orange"}>{s.department}</Badge>
                          </div>
                        </div>
                      </div>
                      <button onClick={e => { e.stopPropagation(); handleRemoveStaff(s.id); }} className="p-1 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all">
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {generated && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                          <span>{hrs}h / {s.maxHoursPerWeek}h</span>
                          <span className={pct > 100 ? "text-red-600 font-semibold" : pct > 90 ? "text-amber-600" : "text-gray-500"}>{pct}%</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${pct > 100 ? "bg-red-500" : pct > 90 ? "bg-amber-400" : "bg-blue-500"}`} style={{ width: `${Math.min(pct, 100)}%` }}></div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Conflicts Tab */}
        {tab === "conflicts" && (
          <div>
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Conflicts & Alerts ({conflicts.length})</h2>
            {conflicts.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Check size={24} className="text-green-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">All Clear</h3>
                <p className="text-sm text-gray-500">{generated ? "No scheduling conflicts detected." : "Generate a schedule first to check for conflicts."}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {conflicts.map((c, i) => (
                  <div key={i} className={`flex items-start gap-3 p-4 rounded-xl border ${c.severity === "high" ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"}`}>
                    <AlertTriangle size={16} className={c.severity === "high" ? "text-red-500 mt-0.5" : "text-amber-500 mt-0.5"} />
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge color={c.severity === "high" ? "red" : "amber"}>{c.type}</Badge>
                      </div>
                      <p className="text-sm text-gray-700 mt-1">{c.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {swapHistory.length > 0 && (
              <div className="mt-8">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Swap History</h3>
                <div className="space-y-2">
                  {swapHistory.map((sw, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200">
                      <ArrowLeftRight size={14} className="text-blue-500" />
                      <span className="text-sm text-gray-700">
                        <strong>{sw.from}</strong> → <strong>{sw.to}</strong> on {sw.day} ({shiftMeta(sw.shift)?.label})
                      </span>
                      <span className="text-xs text-gray-400 ml-auto">{sw.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stats Tab */}
        {tab === "stats" && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Staff", value: staff.length, icon: Users, color: "blue" },
                { label: "Total Shifts Filled", value: Object.values(schedule).reduce((sum, day) => sum + Object.values(day).reduce((s2, arr) => s2 + arr.length, 0), 0), icon: Calendar, color: "green" },
                { label: "High Conflicts", value: conflicts.filter(c => c.severity === "high").length, icon: AlertTriangle, color: "red" },
                { label: "Avg Hours", value: staff.length > 0 ? Math.round(Object.values(hoursMap).reduce((a, b) => a + b, 0) / staff.length) : 0, icon: Clock, color: "purple" },
              ].map((card, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <card.icon size={14} className={`text-${card.color}-500`} />
                    <span className="text-xs text-gray-500 font-medium">{card.label}</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{card.value}</div>
                </div>
              ))}
            </div>

            {/* Hours by Staff */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Hours by Staff Member</h3>
              <div className="space-y-3">
                {staff.sort((a, b) => (hoursMap[b.id] || 0) - (hoursMap[a.id] || 0)).map(s => {
                  const hrs = hoursMap[s.id] || 0;
                  const pct = Math.round(hrs / s.maxHoursPerWeek * 100);
                  const dc = DEPT_COLORS[s.department];
                  return (
                    <div key={s.id} className="flex items-center gap-3">
                      <div className="w-36 truncate text-sm font-medium text-gray-700">{s.name}</div>
                      <div className="flex-1">
                        <div className="h-5 bg-gray-100 rounded-full overflow-hidden relative">
                          <div className={`h-full rounded-full transition-all ${pct > 100 ? "bg-red-500" : pct > 90 ? "bg-amber-400" : "bg-blue-500"}`} style={{ width: `${Math.min(pct, 100)}%` }}></div>
                          <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-gray-700">{hrs}h / {s.maxHoursPerWeek}h</span>
                        </div>
                      </div>
                      <Badge color={pct > 100 ? "red" : pct > 90 ? "amber" : "green"}>{pct}%</Badge>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Department Coverage */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Department Coverage</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {DEPARTMENTS.map(dept => {
                  const dc = DEPT_COLORS[dept];
                  const Icon = DEPT_ICONS[dept];
                  let totalNeeded = 0, totalFilled = 0;
                  DAYS.forEach(day => {
                    SHIFTS.forEach(shift => {
                      const reqs = minStaffing[dept] || {};
                      ROLES.forEach(role => {
                        const needed = reqs[role] || 0;
                        totalNeeded += needed;
                        const count = (schedule[day]?.[shift.id] || []).filter(a => {
                          const s = staff.find(x => x.id === a.staffId);
                          return s && s.department === dept && s.role === role;
                        }).length;
                        totalFilled += Math.min(count, needed);
                      });
                    });
                  });
                  const coveragePct = totalNeeded > 0 ? Math.round(totalFilled / totalNeeded * 100) : 0;
                  return (
                    <div key={dept} className={`rounded-xl border ${dc.border} ${dc.light} p-4`}>
                      <div className="flex items-center gap-2 mb-3">
                        <Icon size={16} className={dc.text} />
                        <span className={`font-semibold text-sm ${dc.text}`}>{dept}</span>
                      </div>
                      <div className="text-3xl font-bold text-gray-900 mb-1">{coveragePct}%</div>
                      <div className="text-xs text-gray-500">{totalFilled}/{totalNeeded} required slots filled</div>
                      <div className="h-1.5 bg-white/60 rounded-full overflow-hidden mt-2">
                        <div className={`h-full rounded-full ${coveragePct >= 100 ? "bg-green-500" : coveragePct >= 80 ? "bg-amber-400" : "bg-red-500"}`} style={{ width: `${Math.min(coveragePct, 100)}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {tab === "settings" && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Department Minimum Staffing Requirements</h3>
              <p className="text-xs text-gray-500 mb-4">Set the minimum number of each role required per shift for every department.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-2 px-3 font-semibold text-gray-600">Department</th>
                      {ROLES.map(r => <th key={r} className="text-center py-2 px-3 font-semibold text-gray-600">{r}s</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {DEPARTMENTS.map(dept => {
                      const dc = DEPT_COLORS[dept];
                      const Icon = DEPT_ICONS[dept];
                      return (
                        <tr key={dept} className="border-b border-gray-50">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <Icon size={14} className={dc.text} />
                              <span className="font-medium text-gray-800">{dept}</span>
                            </div>
                          </td>
                          {ROLES.map(role => (
                            <td key={role} className="py-3 px-3 text-center">
                              <input type="number" min={0} max={10}
                                className="w-14 text-center border border-gray-200 rounded-lg py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                value={minStaffing[dept]?.[role] || 0}
                                onChange={e => {
                                  const val = Math.max(0, parseInt(e.target.value) || 0);
                                  setMinStaffing(prev => ({ ...prev, [dept]: { ...prev[dept], [role]: val } }));
                                }}
                              />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">Shift Templates</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SHIFTS.map(s => (
                  <div key={s.id} className={`rounded-xl border border-${s.color}-200 bg-${s.color}-50 p-4`}>
                    <div className={`flex items-center gap-2 text-${s.color}-700 font-semibold mb-1`}>
                      <Clock size={14} />
                      {s.label}
                    </div>
                    <div className="text-sm text-gray-600">{s.time}</div>
                    <div className="text-xs text-gray-400 mt-1">{s.hours} hours</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <AddStaffModal open={showAddStaff} onClose={() => setShowAddStaff(false)} onAdd={handleAddStaff} />
      <StaffDetailModal open={!!selectedStaff} onClose={() => setSelectedStaff(null)} member={selectedStaff} schedule={schedule} staff={staff} />
      <SwapModal open={showSwap} onClose={() => setShowSwap(false)} staff={staff} schedule={schedule} onSwap={handleSwap} />
    </div>
  );
}
