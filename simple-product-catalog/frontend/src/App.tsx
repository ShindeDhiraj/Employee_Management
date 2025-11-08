import React, { useEffect, useMemo, useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Plus, Trash2, Edit, Search, ChevronDown, X } from "lucide-react";

type Employee = {
  id: number;
  name: string;
  department: string;
  salary: number;
  joiningDate: string;
  email: string;
};

const API = (path: string) => `http://localhost:3000${path}`;
const avatar = (id: number) => `https://i.pravatar.cc/160?img=${(id % 70) + 1}`;

/* ------------------ Debounce Hook ------------------ */
function useDebounced<T>(value: T, delay = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

/* ------------------ Toast Manager ------------------ */
function useToasts() {
  const [toasts, setToasts] = useState<
    {
      id: string;
      type: "success" | "error" | "info";
      title: string;
      body?: string;
    }[]
  >([]);

  function push(data: Omit<(typeof toasts)[0], "id">) {
    const id = String(Date.now() + Math.random());
    setToasts((s) => [...s, { ...data, id }]);
    setTimeout(() => setToasts((s) => s.filter((t) => t.id !== id)), 4000);
  }

  return {
    toasts,
    push,
    remove: (id: string) => setToasts((s) => s.filter((t) => t.id !== id)),
  };
}

/* ------------------ Modal ------------------ */
function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center px-4">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-50 w-full max-w-2xl bg-white rounded-xl shadow-xl p-6">
        <div className="flex items-start justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="p-2 rounded hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

/* ============================================================ */
export default function EmployeeApp() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounced(query);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const [tableSort, setTableSort] = useState<
    | ""
    | "name_asc"
    | "name_desc"
    | "salary_asc"
    | "salary_desc"
    | "joining_asc"
    | "joining_desc"
    | "dept_asc"
    | "dept_desc"
  >("");
  const [isSortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  const [isModalOpen, setModalOpen] = useState(false);
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);

  const [editing, setEditing] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState<Employee | null>(null);

  const [formName, setFormName] = useState("");
  const [formDepartment, setFormDepartment] = useState("");
  const [formSalary, setFormSalary] = useState<number | "">("");
  const [formJoiningDate, setFormJoiningDate] = useState("");
  const [formEmail, setFormEmail] = useState("");

  const qc = useQueryClient();
  const toasts = useToasts();

  /* ------------------ Fetch ------------------ */
  const { data, isFetching } = useQuery({
    queryKey: ["employees", debouncedQuery],
    queryFn: () =>
      axios
        .get(API("/employees"), { params: { q: debouncedQuery } })
        .then((r) => r.data),
  });

  /* ------------------ Mutations ------------------ */
  const addMutation = useMutation({
    mutationFn: (p: Omit<Employee, "id">) =>
      axios.post(API("/employees"), p).then((r) => r.data),
    onSuccess: (res) => {
      qc.invalidateQueries(["employees"]);
      toasts.push({
        type: "success",
        title: "Added",
        body: `${res.name} added.`,
      });
      closeModal();
      setPage(1);
    },
  });

  const editMutation = useMutation({
    mutationFn: (p: Employee) =>
      axios.put(API(`/employees/${p.id}`), p).then((r) => r.data),
    onSuccess: (res) => {
      qc.invalidateQueries(["employees"]);
      toasts.push({
        type: "success",
        title: "Updated",
        body: `${res.name} updated.`,
      });
      closeModal();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => axios.delete(API(`/employees/${id}`)),
    onSuccess: () => {
      qc.invalidateQueries(["employees"]);
      toasts.push({ type: "info", title: "Deleted" });
      setDeleteModalOpen(false);
      setPage(1);
    },
  });

  /* ------------------ Sort & Pagination ------------------ */
  const employees: Employee[] = data || [];

  // ------------------ Sort & Pagination ------------------
  const sortedEmployees: Employee[] = useMemo(() => {
    if (!data) return [];
    const arr = [...data];

    // Default: newest first by joiningDate
    if (!tableSort) {
      return arr.sort(
        (a, b) =>
          new Date(b.joiningDate).getTime() - new Date(a.joiningDate).getTime()
      );
    }

    switch (tableSort) {
      case "name_asc":
        return arr.sort((a, b) => a.name.localeCompare(b.name));
      case "name_desc":
        return arr.sort((a, b) => b.name.localeCompare(a.name));
      case "salary_asc":
        return arr.sort((a, b) => a.salary - b.salary);
      case "salary_desc":
        return arr.sort((a, b) => b.salary - a.salary);
      case "joining_asc":
        return arr.sort(
          (a, b) =>
            new Date(a.joiningDate).getTime() -
            new Date(b.joiningDate).getTime()
        );
      case "joining_desc":
        return arr.sort(
          (a, b) =>
            new Date(b.joiningDate).getTime() -
            new Date(a.joiningDate).getTime()
        );
      case "dept_asc":
        return arr.sort((a, b) => a.department.localeCompare(b.department));
      case "dept_desc":
        return arr.sort((a, b) => b.department.localeCompare(a.department));
      default:
        return arr;
    }
  }, [data, tableSort]);

  const totalPages = Math.max(1, Math.ceil(sortedEmployees.length / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  const paginatedEmployees = sortedEmployees.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  /* ------------------ Modal Handlers ------------------ */
  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setFormName("");
    setFormDepartment("");
    setFormSalary("");
    setFormJoiningDate("");
    setFormEmail("");
  }

  function openAddModal() {
    closeModal();
    setModalOpen(true);
  }
  function openEditModal(emp: Employee) {
    setEditing(emp);
    setFormName(emp.name);
    setFormDepartment(emp.department);
    setFormSalary(emp.salary);
    setFormJoiningDate(emp.joiningDate?.slice(0, 10) ?? "");
    setFormEmail(emp.email ?? "");
    setModalOpen(true);
  }

  function submitForm(e?: React.FormEvent) {
    e?.preventDefault();
    if (
      !formName.trim() ||
      !formDepartment.trim() ||
      formSalary === "" ||
      Number(formSalary) <= 0 ||
      !formJoiningDate ||
      !formEmail.trim() ||
      !/^\S+@\S+\.\S+$/.test(formEmail)
    ) {
      toasts.push({
        type: "error",
        title: "Validation error",
        body: "Provide valid name, department, salary, joining date & email.",
      });
      return;
    }
    const payload: Employee = {
      id: editing?.id ?? 0,
      name: formName.trim(),
      department: formDepartment.trim(),
      salary: Number(formSalary),
      joiningDate: formJoiningDate,
      email: formEmail.trim(),
    };
    editing ? editMutation.mutate(payload) : addMutation.mutate(payload);
  }

  /* ------------------ Close sort dropdown on outside click ------------------ */
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node))
        setSortOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  /* ============================================================ */
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 p-6">
      <div className="max-w-6xl mx-auto mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-indigo-700 flex items-center gap-2">
          👥 Employee Directory
        </h1>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              placeholder="Search employees..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 pr-3 py-2 w-64 border rounded-lg shadow-sm bg-white focus:ring-2 focus:ring-indigo-300"
            />
          </div>
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-indigo-600 rounded-lg shadow text-white hover:bg-indigo-700 flex items-center gap-2"
          >
            <Plus size={16} /> Add Employee
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow p-4">
        {/* Top Bar */}
        <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-slate-500">
            Showing <strong>{sortedEmployees.length}</strong> employees{" "}
            {isFetching && (
              <span className="text-indigo-500 ml-2">Updating...</span>
            )}
          </p>
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => setSortOpen(!isSortOpen)}
              className="flex items-center gap-1 border rounded-lg px-3 py-2 hover:bg-gray-50"
            >
              Sort:{" "}
              {tableSort ? tableSort.replace("_", " ").toUpperCase() : "Select"}{" "}
              <ChevronDown size={14} />
            </button>
            {isSortOpen && (
              <div className="absolute right-0 w-56 bg-white shadow border rounded-md mt-2 z-10">
                {[
                  { label: "Name ↑", value: "name_asc" },
                  { label: "Name ↓", value: "name_desc" },
                  { label: "Salary ↑", value: "salary_asc" },
                  { label: "Salary ↓", value: "salary_desc" },
                  { label: "Joining ↑", value: "joining_asc" },
                  { label: "Joining ↓", value: "joining_desc" },
                  { label: "Department ↑", value: "dept_asc" },
                  { label: "Department ↓", value: "dept_desc" },
                ].map((opt) => (
                  <div
                    key={opt.value}
                    onClick={() => {
                      setTableSort(opt.value as any);
                      setSortOpen(false);
                    }}
                    className="px-4 py-2 hover:bg-indigo-100 cursor-pointer"
                  >
                    {opt.label}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="text-left border-b">
                <th className="py-3 px-3">Avatar</th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Salary</th>
                <th className="py-3 px-3">Joining Date</th>
                <th className="py-3 px-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEmployees.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center p-10">
                    <img
                      src="https://cdn-icons-png.flaticon.com/512/4076/4076549.png"
                      className="h-20 mx-auto mb-3 opacity-70"
                    />
                    No employees found.
                  </td>
                </tr>
              )}
              {paginatedEmployees.map((e) => (
                <tr key={e.id} className="border-b hover:bg-slate-50">
                  <td className="p-3">
                    <img
                      src={avatar(e.id)}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  </td>
                  <td className="p-3">
                    <div className="font-semibold">{e.name}</div>
                    <div className="text-xs text-slate-500">ID: {e.id}</div>
                  </td>
                  <td className="p-3">{e.department}</td>
                  <td className="p-3">{e.email}</td>
                  <td className="p-3">₹ {e.salary.toFixed(2)}</td>
                  <td className="p-3">
                    {new Date(e.joiningDate).toLocaleDateString()}
                  </td>
                  <td className="p-3 flex gap-2">
                    <button
                      onClick={() => openEditModal(e)}
                      className="px-3 py-1 border rounded hover:bg-gray-100 flex items-center gap-1"
                    >
                      <Edit size={14} /> Edit
                    </button>
                    <button
                      onClick={() => {
                        setDeleting(e);
                        setDeleteModalOpen(true);
                      }}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 flex items-center gap-1"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex justify-center mt-6 gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded hover:bg-gray-100 disabled:opacity-50"
          >
            Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
            <button
              key={pNum}
              onClick={() => setPage(pNum)}
              className={`px-3 py-1 border rounded hover:bg-gray-100 ${
                page === pNum ? "bg-indigo-500 text-white" : ""
              }`}
            >
              {pNum}
            </button>
          ))}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 border rounded hover:bg-gray-100 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title={editing ? "Edit Employee" : "Add Employee"}
      >
        <form onSubmit={submitForm} className="space-y-4">
          <div>
            <label className="text-sm">Name</label>
            <input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="w-full mt-1 px-3 py-2 border rounded"
              placeholder="Employee name"
            />
          </div>
          <div>
            <label className="text-sm">Department</label>
            <input
              value={formDepartment}
              onChange={(e) => setFormDepartment(e.target.value)}
              className="w-full mt-1 px-3 py-2 border rounded"
              placeholder="Department"
            />
          </div>
          <div>
            <label className="text-sm">Email</label>
            <input
              type="email"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              className="w-full mt-1 px-3 py-2 border rounded"
              placeholder="employee@example.com"
            />
          </div>
          <div className="flex items-center gap-4">
            <div>
              <label className="text-sm">Salary (₹)</label>
              <input
                type="number"
                min={0}
                value={formSalary === "" ? "" : String(formSalary)}
                onChange={(e) =>
                  setFormSalary(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
                className="w-48 mt-1 px-3 py-2 border rounded"
                placeholder="Salary"
              />
            </div>
            <div>
              <label className="text-sm">Joining Date</label>
              <input
                type="date"
                value={formJoiningDate}
                onChange={(e) => setFormJoiningDate(e.target.value)}
                className="w-48 mt-1 px-3 py-2 border rounded"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 border rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded"
            >
              {editing ? "Update" : "Add"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={isDeleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Delete"
      >
        <p>
          Are you sure you want to delete <strong>{deleting?.name}</strong>?
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={() => setDeleteModalOpen(false)}
            className="px-4 py-2 border rounded"
          >
            Cancel
          </button>
          <button
            onClick={() => deleting && deleteMutation.mutate(deleting.id)}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            Delete
          </button>
        </div>
      </Modal>

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">
        {toasts.toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded shadow text-white ${
              t.type === "success"
                ? "bg-green-500"
                : t.type === "error"
                ? "bg-red-500"
                : "bg-indigo-500"
            }`}
          >
            <strong>{t.title}</strong>{" "}
            {t.body && <span className="block text-sm">{t.body}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
