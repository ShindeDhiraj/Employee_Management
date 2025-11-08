class Employee {
  constructor({ id, name, department, salary, joiningDate, email, createdAt }) {
    this.id = id;
    this.name = name;
    this.department = department;
    this.salary = salary;
    this.joiningDate = joiningDate;
    this.email = email;
    this.createdAt = createdAt ?? new Date().toISOString();
  }
}

module.exports = Employee;
