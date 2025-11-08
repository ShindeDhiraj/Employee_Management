const fs = require("fs");
const path = require("path");
const Employee = require("../entities/Employee");

const DB_FILE = path.join(__dirname, "../../db.json");

function readDB() {
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (e) {
    return { employees: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function validateEmployee({ name, department, salary, joiningDate, email }) {
  if (!name || typeof name !== "string" || name.trim().length < 2) {
    return "Name is required and must be at least 2 characters.";
  }
  if (
    !department ||
    typeof department !== "string" ||
    department.trim().length < 2
  ) {
    return "Department is required and must be at least 2 characters.";
  }
  if (typeof salary !== "number" || salary <= 0) {
    return "Salary is required and must be a positive number.";
  }
  if (!joiningDate || isNaN(new Date(joiningDate).getTime())) {
    return "Joining Date is required and must be a valid date.";
  }
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return "A valid email is required.";
  }
  return null;
}

const employeeService = {
  getAll: ({
    page = 1,
    limit = 10,
    q = "",
    dept = "",
    sort = "createdAt_desc",
  }) => {
    let { employees } = readDB();

    // Filter
    if (q)
      employees = employees.filter((e) =>
        e.name.toLowerCase().includes(q.toLowerCase())
      );
    if (dept)
      employees = employees.filter(
        (e) => e.department.toLowerCase() === dept.toLowerCase()
      );

    // Sort
    switch (sort) {
      case "salary_asc":
        employees.sort((a, b) => a.salary - b.salary);
        break;
      case "salary_desc":
        employees.sort((a, b) => b.salary - a.salary);
        break;
      case "name_asc":
        employees.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name_desc":
        employees.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case "joining_asc":
        employees.sort(
          (a, b) => new Date(a.joiningDate) - new Date(b.joiningDate)
        );
        break;
      case "joining_desc":
        employees.sort(
          (a, b) => new Date(b.joiningDate) - new Date(a.joiningDate)
        );
        break;
      default:
        employees.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // recent first
    }

    // Pagination
    const total = employees.length;
    const skip = (page - 1) * limit;
    const paginated = employees.slice(skip, skip + limit);

    return { total, page, limit, data: paginated };
  },

  create: (payload) => {
    const error = validateEmployee(payload);
    if (error) return { error };

    const db = readDB();
    const employees = db.employees || [];
    const id = employees.length
      ? Math.max(...employees.map((e) => e.id)) + 1
      : 1;

    const employee = new Employee({
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    });
    employees.push(employee);
    writeDB({ employees });
    return employee;
  },

  update: (id, payload) => {
    const db = readDB();
    const idx = db.employees.findIndex((e) => e.id === id);
    if (idx === -1) return { error: "Employee not found" };

    const updated = { ...db.employees[idx], ...payload };
    const error = validateEmployee(updated);
    if (error) return { error };

    db.employees[idx] = updated;
    writeDB({ employees: db.employees });
    return updated;
  },

  delete: (id) => {
    const db = readDB();
    const employees = db.employees || [];
    const filtered = employees.filter((e) => e.id !== id);
    if (filtered.length === employees.length)
      return { error: "Employee not found" };

    writeDB({ employees: filtered });
    return { success: true };
  },
};

module.exports = employeeService;
